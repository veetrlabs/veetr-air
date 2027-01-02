import { minuteReader, type Archive } from "./archive";
import { transfer, type Release } from "./release";
import type { Exchange } from "./catalog";
import {
  lines,
  bleHeader,
  bleRoom,
  boostCommand,
  comfortRaw,
  supports,
  telemetry,
  deviceInfo,
  health,
  type State,
} from "./protocol";
export type Link = {
  update?: (
    r: Release,
    image: Uint8Array,
    progress: (percent: number) => void,
  ) => Promise<void>;
  restart?: () => Promise<void>;
  profiles?: Exchange;
  device?: BluetoothDevice;
  close: () => void;
  comfort?: (temperature: number) => Promise<void>;
  boost?: (minutes: number) => Promise<void>;
  send?: (s: string) => Promise<void>;
};
type Data = (s: State) => void;
const uuid = (id: number) => `3bb4610${id}-9b26-48d0-81de-f4244bea2071`;
// A browser grant only skips the chooser. The controller checks the OS bond.
export async function knownController(id?: string) {
  if (!navigator.bluetooth?.getDevices) return;
  try {
    const devices = (await navigator.bluetooth.getDevices()).filter((d) =>
      id ? d.id === id : d.name === "VeetrAir",
    );
    if (devices.length === 1) return devices[0];
  } catch {
    // The device chooser still works when enumeration is unavailable.
  }
}

export type BlePhase = "choose" | "connect" | "verify" | "reconnect" | "read";
export class BleSetupError extends Error {
  constructor(
    public step: string,
    cause: unknown,
  ) {
    super(step, { cause });
    this.name = cause instanceof Error ? cause.name : "Error";
  }
  get diagnostic() {
    return this.step + " · " + this.name;
  }
}
export async function ble(
  data: Data,
  lost: (device: BluetoothDevice) => void,
  known?: BluetoothDevice,
  retry = false,
  signal?: AbortSignal,
  progress?: (phase: BlePhase) => void,
  reconnect = retry || !!known,
  beforeRead?: () => Promise<boolean>,
): Promise<Link> {
  const device =
    known ??
    (await navigator.bluetooth.requestDevice({
      filters: [{ services: [uuid(0)] }],
    }));
  signal?.throwIfAborted();
  progress?.("connect");
  let closed = false;
  let timer: number | undefined;
  const disconnect = () => {
    if (!closed) {
      close();
      lost(device);
    }
  };
  function close() {
    closed = true;
    window.clearTimeout(timer);
    device.removeEventListener("gattserverdisconnected", disconnect);
    device.gatt?.disconnect();
  }
  // A system authentication dialog can leave a GATT promise pending after disconnect.
  let rejectSetup: (error: Error) => void;
  const interrupted = new Promise<never>((_, reject) => {
    rejectSetup = reject;
  });
  const aborted = () =>
    rejectSetup(new DOMException("Cancelled", "AbortError"));
  const dropped = () =>
    rejectSetup(new DOMException("Disconnected during setup", "NetworkError"));
  let step = "GATT connect";
  let deadline = window.setTimeout(
    () => rejectSetup(new DOMException("BLE timeout", "TimeoutError")),
    reconnect ? 8000 : 60000,
  );
  device.addEventListener("gattserverdisconnected", dropped);
  signal?.addEventListener("abort", aborted);
  async function setup(): Promise<Link> {
    let server = await device.gatt!.connect();
    let connectedAt = performance.now();
    const pause = (ms: number) =>
      new Promise<void>((resolve) => window.setTimeout(resolve, ms));
    if (closed) throw Error("Cancelled");
    progress?.("verify");
    if (beforeRead) {
      step = "BLE PIN";
      const paired = await beforeRead();
      if (closed) throw Error("Cancelled");
      clearTimeout(deadline);
      deadline = window.setTimeout(
        () => rejectSetup(new DOMException("BLE timeout", "TimeoutError")),
        paired ? 12000 : 8000,
      );
      if (paired) {
        // macOS may leave discovery pending on the connection used for pairing.
        // Reuse the selected device, ignoring only our intentional disconnect.
        progress?.("reconnect");
        step = "GATT reconnect";
        device.removeEventListener("gattserverdisconnected", dropped);
        let done!: () => void;
        const disconnected = new Promise<void>((resolve) => {
          done = resolve;
        });
        device.addEventListener("gattserverdisconnected", done);
        try {
          device.gatt!.disconnect();
          await Promise.race([disconnected, pause(1000)]);
        } finally {
          device.removeEventListener("gattserverdisconnected", done);
        }
        await pause(500);
        if (closed) throw Error("Cancelled");
        device.addEventListener("gattserverdisconnected", dropped);
        server = await device.gatt!.connect();
        if (closed) throw Error("Cancelled");
        connectedAt = performance.now();
        progress?.("verify");
      }
    }
    step = "GATT service";
    const service = await server.getPrimaryService(uuid(0));
    step = "GATT status";
    const status = await service.getCharacteristic(uuid(1));
    // Give the OS time to restore link encryption before the first protected read.
    if (reconnect || beforeRead) {
      const remaining = 2000 - (performance.now() - connectedAt);
      if (remaining > 0) await pause(remaining);
    }
    let command: BluetoothRemoteGATTCharacteristic | undefined;
    let room: BluetoothRemoteGATTCharacteristic | undefined;
    let stats: BluetoothRemoteGATTCharacteristic | null | undefined;
    let metadata: BluetoothRemoteGATTCharacteristic | null | undefined;
    let verified = false;
    async function refresh() {
      if (closed) throw Error("Disconnected");
      step = "GATT status read";
      const packet = await status.readValue();
      step = "GATT status format";
      const { state, count } = bleHeader(packet);
      if (closed) throw Error("Cancelled");
      if (!verified) {
        verified = true;
        progress?.("read");
      }
      for (let i = 0; i < count; i++) {
        if (closed) throw Error("Cancelled");
        step = "GATT room";
        room ??= await service.getCharacteristic(uuid(3));
        step = "GATT room read";
        state.rooms.push(
          bleRoom(await room.readValue(), state.rooms.at(-1)?.room ?? 0),
        );
      }
      if (!closed && metadata !== null) {
        try {
          metadata ??= await service.getCharacteristic(uuid(5));
          if (metadata?.uuid === uuid(5))
            state.info = deviceInfo(await metadata.readValue());
          else metadata = null;
        } catch (e) {
          if ((e as Error).name === "NotFoundError") metadata = null;
        }
      }
      if (!closed && state.info?.total && stats !== null) {
        try {
          stats ??= await service.getCharacteristic(uuid(6));
          if (stats?.uuid === uuid(6))
            state.health = health(await stats.readValue());
          else stats = null;
        } catch (e) {
          if ((e as Error).name === "NotFoundError") stats = null;
        }
      }
      if (!closed) data(state);
    }
    // Some platforms reject the first encrypted read while the OS asks for a PIN.
    const started = Date.now();
    for (;;) {
      try {
        await refresh();
        break;
      } catch (e) {
        if (
          retry ||
          !server.connected ||
          Date.now() - started > 60000 ||
          !(e instanceof DOMException) ||
          !["NetworkError", "SecurityError", "NotSupportedError"].includes(
            e.name,
          )
        )
          throw e;
        await new Promise((resolve) => window.setTimeout(resolve, 1000));
      }
    }
    if (closed) throw Error("Cancelled");
    device.addEventListener("gattserverdisconnected", disconnect);
    let queue = Promise.resolve();
    let failures = 0;
    function poll() {
      if (closed) return;
      timer = window.setTimeout(
        () => {
          queue = queue
            .then(refresh)
            .then(() => {
              failures = 0;
              poll();
            })
            .catch((error) => {
              if (
                server.connected &&
                error?.name === "NetworkError" &&
                ++failures < 3
              )
                poll();
              else disconnect();
            });
        },
        failures ? 1000 : 5000,
      );
    }
    poll();
    function write(bytes: Uint8Array<ArrayBuffer>) {
      const result = queue.then(async () => {
        if (closed) throw Error("Disconnected");
        command ??= await service.getCharacteristic(uuid(2));
        if (closed) throw Error("Disconnected");
        await command.writeValueWithResponse(bytes);
        await refresh();
      });
      queue = result.catch(() => {});
      return result;
    }
    let tags: BluetoothRemoteGATTCharacteristic | undefined;
    const profiles: Exchange = (request) => {
      const result = queue.then(async () => {
        if (closed) throw Error("Disconnected");
        tags ??= await service.getCharacteristic(uuid(4));
        if (!tags?.writeValueWithResponse || tags.uuid !== uuid(4))
          throw new DOMException("Legacy", "NotFoundError");
        await tags.writeValueWithResponse(Uint8Array.from(request));
        const v = await tags.readValue();
        return new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
      });
      queue = result.then(
        () => {},
        () => {},
      );
      return result;
    };
    return {
      profiles,
      close,
      device,
      boost: (minutes) => write(boostCommand(minutes)),
      comfort: (temperature) =>
        write(Uint8Array.of(2, comfortRaw(temperature))),
    };
  }
  try {
    return await Promise.race([setup(), interrupted]);
  } catch (e) {
    close();
    throw new BleSetupError(step, e);
  } finally {
    clearTimeout(deadline);
    signal?.removeEventListener("abort", aborted);
    device.removeEventListener("gattserverdisconnected", dropped);
  }
}
type Port = {
  getInfo(): { usbVendorId?: number; usbProductId?: number };
  open: (o: { baudRate: number }) => Promise<void>;
  close: () => Promise<void>;
  readable: ReadableStream<Uint8Array>;
  writable: WritableStream<Uint8Array>;
};
const usbFilter = { usbVendorId: 0x303a, usbProductId: 0x1001 };
function serialApi() {
  return (
    navigator as Navigator & {
      serial: {
        requestPort(o: object): Promise<Port>;
        getPorts(): Promise<Port[]>;
      };
    }
  ).serial;
}
export async function knownUsb() {
  try {
    const ports = (await serialApi().getPorts()).filter((port) => {
      const info = port.getInfo();
      return (
        info.usbVendorId === usbFilter.usbVendorId &&
        info.usbProductId === usbFilter.usbProductId
      );
    });
    if (ports.length === 1) return ports[0];
  } catch {
    // No persistent Web Serial permission. Leave selection to the user.
  }
}
export async function usb(
  data: Data,
  lost: () => void,
  event: (s: string) => void,
  granted?: Port,
  onArchive?: (a: Archive) => void,
): Promise<Link> {
  const port =
    granted ?? (await serialApi().requestPort({ filters: [usbFilter] }));
  await port.open({ baudRate: 115200 });
  const reader = port.readable.getReader(),
    writer = port.writable.getWriter();
  let closed = false;
  const send = (s: string) => writer.write(new TextEncoder().encode(s + "\n"));
  let hasProfiles = false;
  let received: ((line: string) => void) | undefined;
  const profiles: Exchange = (request) =>
    new Promise((resolve, reject) => {
      if (closed || received) return reject(Error("Unavailable"));
      function fail() {
        clearTimeout(timer);
        received = undefined;
        reject(Error("Metadata unavailable"));
      }
      const timer = window.setTimeout(fail, 2500);
      received = (line) => {
        if (!/^tags ([0-9a-f]{2}){1,20}$/.test(line)) return fail();
        clearTimeout(timer);
        received = undefined;
        resolve(
          Uint8Array.from(line.slice(5).match(/../g)!, (x) => parseInt(x, 16)),
        );
      };
      void send(
        "tags " +
          Array.from(request, (n) => n.toString(16).padStart(2, "0")).join(""),
      ).catch(fail);
    });
  let firmwareReply: ((s: string) => void) | undefined;
  let writing = false;
  async function update(
    r: Release,
    image: Uint8Array,
    progress: (percent: number) => void,
  ) {
    if (closed || writing || received || ack) throw Error("Busy");
    writing = true;
    try {
      await transfer(
        r,
        image,
        (line, expected) =>
          new Promise<void>((resolve, reject) => {
            if (closed) return reject(Error("Disconnected"));
            const finish = (reply: string) => {
              if (firmwareReply !== finish) return;
              clearTimeout(timeout);
              firmwareReply = undefined;
              if (reply === expected) resolve();
              else reject(Error("Transfer rejected"));
            };
            const timeout = window.setTimeout(() => finish("timeout"), 12000);
            firmwareReply = finish;
            void send(line).catch(() => finish("failed"));
          }),
        progress,
      );
    } catch (error) {
      if (!closed) void send("fw abort").catch(() => {});
      throw error;
    } finally {
      writing = false;
    }
  }
  let ack: ((ok: boolean) => void) | undefined;
  const minutes = minuteReader(send, (a) => {
    if (!closed) onArchive?.(a);
  });
  const read = telemetry();
  let initialized = false;
  const receive = lines((line) => {
    if (line.startsWith("minute ") || line.startsWith("minutes "))
      return minutes(line);
    if (line.startsWith("fw ")) return firmwareReply?.(line);
    if (/^restart (accepted|busy)$/.test(line))
      return ack?.(line === "restart accepted");
    if (line === "tags v1") {
      if (!hasProfiles) {
        hasProfiles = true;
        event(line);
      }
      return;
    }
    if (line.startsWith("tags ")) return received?.(line);
    if (/^BLE (?:[0-9]{6}|waiting|paired)$/.test(line)) return event(line);
    const s = read(line);
    if (s) {
      if (!initialized) {
        initialized = true;
        const failed = () => reader.cancel().catch(() => {});
        if (supports(s, "labels")) void send("labels").catch(failed);
        if (supports(s, "history"))
          void send("clock " + Math.floor(Date.now() / 1000)).catch(failed);
      }
      data(s);
    } else if (
      /^(pair\/unpair 120s|paired (room|button) \d+|slot unavailable|pair failed.*|PASE failed|labels (begin|end|failed)|label .+|api .+)$/.test(
        line,
      )
    )
      event(line);
  });
  const poll = () =>
    send("status").catch(() => reader.cancel().catch(() => {}));
  const timer = setInterval(poll, 5000);
  void poll();
  void (async () => {
    try {
      while (!closed) {
        const { value, done } = await reader.read();
        if (done) break;
        receive(value);
      }
    } catch {
    } finally {
      firmwareReply?.("closed");
      clearInterval(timer);
      reader.releaseLock();
      writer.releaseLock();
      await port.close().catch(() => {});
      if (!closed) lost();
    }
  })();
  return {
    send,
    update,
    restart: () =>
      new Promise<void>((resolve, reject) => {
        if (closed || ack || received) return reject(Error("Busy"));
        const done = (ok: boolean) => {
          if (ack !== done) return;
          clearTimeout(timeout);
          ack = undefined;
          if (ok) resolve();
          else reject(Error("Restart not confirmed"));
        };
        const timeout = window.setTimeout(() => done(false), 3000);
        ack = done;
        void send("restart confirm").catch(() => done(false));
      }),
    get profiles() {
      return hasProfiles ? profiles : undefined;
    },
    comfort: (temperature) => send("comfort " + comfortRaw(temperature)),
    close() {
      closed = true;
      clearInterval(timer);
      firmwareReply?.("closed");
      ack?.(false);
      received?.("closed");
      void reader.cancel().catch(() => {});
    },
  };
}
