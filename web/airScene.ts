import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export type View =
  "closed" | "open" | "exploded" | "rails" | "magnets" | "antenna";
export type Part =
  "base" | "magnets" | "board" | "rails" | "display" | "lid" | "antenna";
const distances: Record<string, number> = {
  base: 0,
  magnets: 32,
  rings: 55,
  board: 89,
  rails: 135,
  screws: 176,
  display: 212,
  lid: 300,
  leads: 0,
  connector: 32,
  nut: 32,
  antenna: 32,
  coax: 0,
};
export async function createScene(
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 2400);
  camera.position.z = 1000;
  const model = (await new GLTFLoader().loadAsync("/build/air-clip.glb")).scene;
  const frame = new T.Group();
  scene.add(frame);
  frame.add(model);
  model.scale.setScalar(1000);
  const parts = Object.fromEntries(model.children.map((p) => [p.name, p]));
  for (const part of model.children)
    part.traverse((child) => {
      if (child instanceof T.Mesh) {
        child.material.flatShading = true;
        child.castShadow = true;
        child.receiveShadow = true;
        child.geometry.computeBoundingBox();
      }
    });
  let seated = false;
  let hidden = new Set<Part>();
  const glass = new T.Mesh(
    new T.PlaneGeometry(0.06689, 0.02905),
    new T.MeshBasicMaterial({ color: 0xeff3e8 }),
  );
  glass.position.set(0.0577, 0.0368, 0.03008);
  parts.display.add(glass);
  // The text faces inward and reads left to right with the lid open.
  const card = new T.Mesh(
    new T.PlaneGeometry(0.086, 0.046),
    new T.MeshBasicMaterial({ color: 0xffffff }),
  );
  card.rotation.y = Math.PI;
  card.position.set(0.055, -0.009, 0.03035);
  parts.lid.add(card);
  const release = () =>
    model.traverse((m) => {
      if (m instanceof T.Mesh) {
        m.geometry.dispose();
        m.material.map?.dispose();
        m.material.dispose();
      }
    });
  if (signal.aborted) {
    release();
    return;
  }
  let renderer: T.WebGLRenderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch (err) {
    release();
    throw err;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const key = new T.DirectionalLight(0xfffaf0, 2.1);
  key.position.set(-270, 420, 480);
  key.castShadow = true;
  Object.assign(key.shadow.camera, {
    left: -320,
    right: 320,
    bottom: -320,
    top: 320,
    near: 1,
    far: 1300,
  });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.normalBias = 0.25;
  const rim = new T.DirectionalLight(0xc9dfff, 1.05);
  rim.position.set(1, 0, -1);
  scene.add(new T.HemisphereLight(0xf5fbff, 0xd7e3fb, 1.62), key, rim);
  let mode: View = "closed",
    zoom = 1,
    yaw = -0.48,
    pitch = -0.29,
    spread = 0,
    hinge = 0,
    raf = 0;
  const bounds = new T.Box3(),
    box = new T.Box3();
  function draw() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h || signal.aborted) return;
    // Measure in assembly space so orbiting never changes the scale or pivot.
    frame.rotation.set(0, 0, 0);
    frame.position.set(0, 0, 0);
    const detached = mode === "antenna" && !seated ? 1 : spread;
    const offsets: Record<string, number> = {
      connector: 18,
      nut: -10,
      antenna: -28,
    };
    for (const [name, obj] of Object.entries(parts)) {
      // Frame the complete assembly so toggling parts never moves the camera.
      obj.visible = true;
      const lift = seated
        ? 0
        : mode === "rails" && name === "screws"
          ? 33
          : mode === "rails" && name === "rails"
            ? 12
            : mode === "magnets" && name === "magnets"
              ? 21
              : mode === "magnets" && name === "rings"
                ? 37
                : 0;
      obj.position.set(
        0,
        ((offsets[name] ?? 0) * detached) / 1000,
        (distances[name] * spread + lift) / 1000,
      );
    }
    const pivot = new T.Vector3(0.0012, 0, 0.0165);
    parts.lid.rotation.y = -hinge;
    parts.lid.position
      .add(pivot)
      .sub(pivot.clone().applyQuaternion(parts.lid.quaternion));
    frame.updateMatrixWorld(true);
    bounds.makeEmpty();
    frame.traverseVisible((m) => {
      if (m instanceof T.Mesh) {
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
        bounds.union(
          box.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld),
        );
      }
    });
    const sphere = bounds.getBoundingSphere(new T.Sphere());
    if (mode === "antenna") {
      sphere.center.set(94, -18, 23);
      sphere.radius = 53;
    }
    for (const [name, obj] of Object.entries(parts)) {
      if (name === "coax") {
        obj.visible =
          detached < 0.01 &&
          !hidden.has("antenna") &&
          !hidden.has("base") &&
          !hidden.has("board");
      } else if (name in offsets) {
        obj.visible = !hidden.has("antenna");
      } else if (name === "leads") {
        obj.visible =
          spread < 0.01 &&
          !hidden.has("base") &&
          !hidden.has("board") &&
          !hidden.has("display");
      } else {
        const part =
          name === "rings"
            ? "magnets"
            : name === "screws"
              ? "rails"
              : (name as Part);
        obj.visible = !hidden.has(part);
      }
    }
    frame.rotation.set(pitch, yaw, 0, "YXZ");
    frame.position
      .copy(sphere.center)
      .negate()
      .applyQuaternion(frame.quaternion);
    const scale = (2 * sphere.radius) / (Math.min(w, h) * 0.94 * zoom);
    camera.left = (-w * scale) / 2;
    camera.right = -camera.left;
    camera.top = (h * scale) / 2;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  const resize = new ResizeObserver(() => {
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    draw();
  });
  resize.observe(canvas);
  for (const [surface, url] of [
    [glass, "/build/panel-overview.png"],
    [card, "/build/air-card-en.svg"],
  ] as const) {
    new T.TextureLoader().load(url, (tex) => {
      if (signal.aborted) {
        tex.dispose();
        return;
      }
      tex.colorSpace = T.SRGBColorSpace;
      tex.anisotropy = 4;
      surface.material.map = tex;
      surface.material.needsUpdate = true;
      draw();
    });
  }
  function select(next: View, instant = false) {
    cancelAnimationFrame(raf);
    const old = mode;
    mode = next;
    if (old !== next) seated = false;
    const from = [spread, hinge, yaw, pitch, zoom],
      to = [
        +(next === "exploded"),
        next === "open" ? 2.86 : 0,
        next === "antenna"
          ? -0.68
          : next === "rails"
            ? -0.52
            : next === "magnets"
              ? -0.82
              : next === "exploded"
                ? -1.08
                : next === "open"
                  ? 0.15
                  : -0.48,
        next === "antenna"
          ? -0.96
          : next === "rails"
            ? -0.42
            : next === "magnets"
              ? -0.62
              : next === "exploded"
                ? -0.43
                : -0.29,
        1,
      ];
    const start = performance.now();
    function tick() {
      const fraction =
        instant ||
        matchMedia("(prefers-reduced-motion: reduce)").matches ||
        !(
          ["closed", "open", "exploded"].includes(old) &&
          ["closed", "open", "exploded"].includes(next)
        )
          ? 1
          : Math.min(1, (performance.now() - start) / 700);
      const t = fraction * fraction * (3 - 2 * fraction);
      [spread, hinge, yaw, pitch, zoom] = to.map((v, i) =>
        T.MathUtils.lerp(from[i], v, t),
      );
      draw();
      if (fraction < 1) raf = requestAnimationFrame(tick);
    }
    tick();
  }
  const pointers = new Map<number, T.Vector2>();
  function down(e: PointerEvent) {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, new T.Vector2(e.clientX, e.clientY));
  }
  function move(e: PointerEvent) {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const next = new T.Vector2(e.clientX, e.clientY);
    if (pointers.size === 1) {
      yaw += (next.x - prev.x) * 0.011;
      pitch = T.MathUtils.clamp(pitch + (next.y - prev.y) * 0.011, -1.56, 1.56);
    } else {
      const other = [...pointers.values()].find((v) => v !== prev)!;
      zoom = T.MathUtils.clamp(
        (zoom * next.distanceTo(other)) / Math.max(1, prev.distanceTo(other)),
        0.6,
        3,
      );
    }
    prev.copy(next);
    draw();
  }
  function magnify(factor: number) {
    zoom = T.MathUtils.clamp(zoom * factor, 0.6, 3);
    draw();
  }
  let gestureStart: number | undefined;
  const options = { signal, passive: false };
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!e.deltaY || e.metaKey) return;
      if (gestureStart !== undefined) {
        e.preventDefault();
        return;
      }
      const pixels =
        e.deltaY *
        (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight : 1);
      const factor = Math.exp(
        T.MathUtils.clamp(-pixels * (e.ctrlKey ? 0.01 : 0.0018), -0.4, 0.4),
      );
      // Let ordinary scrolling continue past the zoom limits.
      if (
        !e.ctrlKey &&
        ((zoom <= 0.6 && factor < 1) || (zoom >= 3 && factor > 1))
      )
        return;
      e.preventDefault();
      magnify(factor);
    },
    options,
  );
  // Safari sends native trackpad gestures instead of Ctrl+wheel.
  canvas.addEventListener(
    "gesturestart",
    (e) => {
      if (pointers.size >= 2) return;
      e.preventDefault();
      gestureStart = zoom;
    },
    options,
  );
  canvas.addEventListener(
    "gesturechange",
    (e) => {
      if (gestureStart === undefined) return;
      e.preventDefault();
      const scale = (e as Event & { scale: number }).scale;
      if (Number.isFinite(scale)) magnify((gestureStart * scale) / zoom);
    },
    options,
  );
  canvas.addEventListener(
    "gestureend",
    () => {
      gestureStart = undefined;
    },
    { signal },
  );
  canvas.addEventListener("pointerdown", down, { signal });
  canvas.addEventListener("pointermove", move, { signal });
  canvas.addEventListener(
    "lostpointercapture",
    (e) => pointers.delete(e.pointerId),
    { signal },
  );
  canvas.addEventListener(
    "keydown",
    (e) => {
      if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key))
        return;
      e.preventDefault();
      yaw += e.key === "ArrowRight" ? 0.2 : e.key === "ArrowLeft" ? -0.2 : 0;
      pitch += e.key === "ArrowDown" ? 0.2 : e.key === "ArrowUp" ? -0.2 : 0;
      draw();
    },
    { signal },
  );
  signal.addEventListener(
    "abort",
    () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      key.shadow.dispose();
      release();
      renderer.dispose();
    },
    { once: true },
  );
  return {
    select,
    magnify,
    setHidden(next: Set<Part>) {
      hidden = next;
      draw();
    },
    setSeated(value: boolean) {
      seated = value;
      draw();
    },
  };
}
