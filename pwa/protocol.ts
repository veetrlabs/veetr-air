export type Room = {
  room: number;
  rssi?: number;
  measuredAt?: number;
  co2: number | null;
  temperature: number | null;
  humidity: number | null;
  pm25: number | null;
};
// Shared with firmware/main/board.hpp. Undeclared capabilities mean a legacy controller.
const features = {
  blePair: 1,
  apiKeys: 2,
  labels: 4,
  commissioning: 8,
  ethernet: 16,
  ventilation: 32,
  history: 64,
} as const;
export function supports(s: State, feature: keyof typeof features) {
  return s.capabilities === undefined || !!(s.capabilities & features[feature]);
}
export function deviceInfo(v: DataView) {
  if (
    v.byteLength !== 20 ||
    ![1, 2].includes(v.getUint8(0)) ||
    ![1, 2, 3, 4].includes(v.getUint8(1))
  )
    return;
  const ip = [12, 13, 14, 15].map((i) => v.getUint8(i)).join(".");
  return {
    model: v.getUint8(1) === 2 ? "Thumbtroller" : "C28",
    ...(v.getUint8(1) >= 3 && {
      profile: v.getUint8(1) === 3 ? "C28-H4" : "C28-H8",
    }),
    flags: v.getUint8(2),
    reason: v.getUint8(3),
    version: v.getUint32(4, true),
    uptime: v.getUint32(8, true),
    ip: ip === "0.0.0.0" ? "" : ip,
    heap:
      v.getUint8(0) === 1 ? v.getUint32(16, true) : v.getUint16(16, true) * 16,
    ...(v.getUint8(0) === 2 && { total: v.getUint16(18, true) * 16 }),
  };
}
export function health(v: DataView) {
  if (v.byteLength !== 20 || v.getUint32(0, true) !== 1) return;
  const samples = v.getUint32(4, true),
    good = v.getUint32(8, true),
    drops = v.getUint32(12, true),
    minHeap = v.getUint32(16, true);
  if (samples > 17280 || good > samples || drops > samples - good) return;
  return { samples, good, drops, minHeap };
}
export type State = {
  health?: ReturnType<typeof health>;
  info?: ReturnType<typeof deviceInfo>;
  capabilities?: number;
  comfort?: number;
  canSetComfort?: boolean;
  boostSeconds?: number;
  canControl?: boolean;
  thread: number;
  lan: number;
  mode: number;
  peak: number;
  requested: number;
  level_raw: number;
  rooms: Room[];
  buttons?: number;
  supply?: number | null;
  extract?: number | null;
  preheating?: boolean;
  outdoor?: number | null;
  outdoorHumidity?: number | null;
};
export function status(line: string): State | null {
  const m = line.match(
    /^thread ([01]) lan ([01]) rooms (\d+) mode ([012]) peak (\d+) requested (\d+) actual (\d+) RAM (\d+)$/,
  );
  if (!m) return null;
  const [, thread, lan, , mode, peak, requested, level_raw] = m.map(Number);
  return { thread, lan, mode, peak, requested, level_raw, rooms: [] };
}
function validate(s: State): State {
  if (
    ![0, 1, 2].includes(s?.mode) ||
    ![s.thread, s.lan].every((v) => v === 0 || v === 1) ||
    ![s.peak, s.requested, s.level_raw].every(
      (v) => Number.isSafeInteger(v) && v >= 0,
    ) ||
    ![s.supply, s.extract].every(
      (v) => v == null || (Number.isFinite(v) && v >= 0 && v <= 100),
    ) ||
    (s.preheating != null && typeof s.preheating !== "boolean") ||
    (s.outdoorHumidity != null &&
      (!Number.isFinite(s.outdoorHumidity) ||
        s.outdoorHumidity < 0 ||
        s.outdoorHumidity > 100)) ||
    (s.outdoor != null &&
      (!Number.isFinite(s.outdoor) || s.outdoor < -20 || s.outdoor > 107.5)) ||
    !Array.isArray(s.rooms) ||
    !s.rooms.every(
      (r: Room) =>
        Number.isInteger(r.room) &&
        r.room > 0 &&
        r.room <= 8191 &&
        [r.co2, r.temperature, r.humidity, r.pm25].every(
          (v) => v === null || Number.isFinite(v),
        ),
    ) ||
    new Set(s.rooms.map((r: Room) => r.room)).size !== s.rooms.length
  )
    throw Error("Neplatná data centrály.");
  return s;
}
export function pair(slot: number, button: boolean, raw: string) {
  const code = raw
    .trim()
    .toUpperCase()
    .replace(/^(\d{4})-(\d{3})-(\d{4})$/, "$1$2$3");
  if (
    !Number.isInteger(slot) ||
    slot < 1 ||
    slot > 8191 ||
    !/^(?:MT:[0-9A-Z.\-]{19,92}|\d{11})$/.test(code)
  )
    throw Error("Zadej 11 číslic nebo naskenuj Matter QR kód.");
  return (button ? "pair-button " : "pair ") + slot + " " + code;
}
export function lines(onLine: (s: string) => void) {
  const decoder = new TextDecoder();
  let rest = "";
  return (chunk: Uint8Array) => {
    const parts = (rest + decoder.decode(chunk, { stream: true })).split("\n");
    rest = parts.pop()!;
    if (rest.length > 65536) throw Error("Zpráva je příliš dlouhá.");
    parts.forEach((p) => onLine(p.trim()));
  };
}

export function encodeLabel(name: string) {
  const bytes = new TextEncoder().encode(name.trim());
  if (!bytes.length || bytes.length > 72 || /[\x00-\x1f\x7f]/.test(name))
    throw Error("Zkrať název zařízení.");
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
export function parseLabel(line: string) {
  const match =
    /^label (room|button) ([1-9]\d{0,3}) ((?:[0-9a-f]{2}){1,72})$/.exec(line);
  if (!match || +match[2] > 8191) return;
  try {
    const name = new TextDecoder("utf-8", { fatal: true }).decode(
      Uint8Array.from(match[3].match(/../g)!, (x) => parseInt(x, 16)),
    );
    if (encodeLabel(name) === match[3])
      return { key: match[1] + " " + match[2], name };
  } catch {
    return;
  }
}

// Older consoles only send the final status line. Never reuse an incomplete batch.
function validSignal(dbm: number) {
  return Number.isInteger(dbm) && dbm >= -127 && dbm < 0 ? dbm : undefined;
}
export function telemetry() {
  let info: State["info"];
  let stats: State["health"];
  let capabilities: number | undefined;
  let batch:
    | Pick<
        State,
        | "rooms"
        | "supply"
        | "extract"
        | "outdoor"
        | "outdoorHumidity"
        | "comfort"
        | "canSetComfort"
        | "preheating"
      >
    | undefined;
  return (line: string) => {
    const parts = line.split(" ");
    if (parts[0] === "health") {
      stats = /^health [a-f0-9]{40}$/.test(line)
        ? health(
            new DataView(
              Uint8Array.from(parts[1].match(/../g)!, (x) => parseInt(x, 16))
                .buffer,
            ),
          )
        : undefined;
      return;
    }
    if (parts[0] === "info") {
      info = /^info [a-f0-9]{40}$/.test(line)
        ? deviceInfo(
            new DataView(
              Uint8Array.from(parts[1].match(/../g)!, (x) => parseInt(x, 16))
                .buffer,
            ),
          )
        : undefined;
      return;
    }
    if (parts[0] === "caps") {
      capabilities =
        /^caps 1 [0-9]{1,3}$/.test(line) && +parts[2] <= 127 ? +parts[2] : 0;
      return;
    }
    if (parts[0] === "air") {
      batch = undefined;
      if (
        !/^air (-1|\d{1,3}) (-1|\d{1,3}) (null|-?\d+(?:\.\d+)?)(?: (null|\d+(?:\.\d+)?))?$/.test(
          line,
        )
      )
        return;
      const [, a, b, c, rh] = parts;
      batch = {
        rooms: [],
        supply: a === "-1" ? null : +a,
        extract: b === "-1" ? null : +b,
        outdoor: c === "null" ? null : +c,
        ...(rh !== undefined && {
          outdoorHumidity: rh === "null" ? null : +rh,
        }),
      };
      return;
    }
    if (batch && /^comfort (6[4-9]|[78]\d|9[0-6]) [01]$/.test(line)) {
      batch.comfort = +parts[1] / 2 - 20;
      batch.canSetComfort = parts[2] === "1";
      return;
    }
    if (batch && /^heater [01]$/.test(line)) {
      batch.preheating = parts[1] === "1";
      return;
    }
    if (batch && parts[0] === "reading") {
      if (
        !/^reading \d{1,4}( (null|-?\d+(?:\.\d+)?)){4}$/.test(line) ||
        batch.rooms.length >= 8191
      ) {
        batch = undefined;
        return;
      }
      const [co2, temperature, humidity, pm25] = parts
        .slice(2)
        .map((v) => (v === "null" ? null : +v));
      batch.rooms.push({ room: +parts[1], co2, temperature, humidity, pm25 });
      return;
    }
    if (batch && /^link \d+ \d+ -?\d+$/.test(line)) {
      const room = batch.rooms.at(-1);
      if (room && room.room === +parts[1] && +parts[2] <= 4294967295) {
        room.measuredAt = Date.now() - Number(parts[2]);
        room.rssi = validSignal(+parts[3]);
      }
      return;
    }
    const s = status(line);
    if (!s) return;
    if (stats) s.health = stats;
    stats = undefined;
    if (info) s.info = info;
    info = undefined;
    if (capabilities !== undefined) s.capabilities = capabilities;
    const data = batch;
    batch = undefined;
    if (!data || data.rooms.length !== +parts[5]) return s;
    try {
      return validate({ ...s, ...data });
    } catch {
      return s;
    }
  };
}

// GATT v1: one 20-byte status read resets the cursor for successive room reads.
export function bleHeader(v: DataView) {
  if (
    v.byteLength !== 20 ||
    v.getUint8(0) !== 1 ||
    v.getUint8(8) > 90 ||
    v.getUint8(9) > 6 ||
    v.getUint8(4) > 3 ||
    v.getUint8(5) > 4 ||
    v.getUint16(14, true) > 3600 ||
    v.getUint8(16) > 1
  )
    throw Error("Invalid BLE status");
  const pct = (i: number) => (v.getUint8(i) === 255 ? null : v.getUint8(i));
  const temp = v.getInt16(12, true);
  const state = validate({
    ...(v.getUint8(18) >= 128 && { capabilities: v.getUint8(18) & 127 }),
    mode: v.getUint8(1),
    thread: v.getUint8(2),
    lan: v.getUint8(3),
    requested: v.getUint8(4),
    level_raw: v.getUint8(5),
    peak: v.getUint16(6, true),
    buttons: v.getUint8(9),
    supply: pct(10),
    extract: pct(11),
    outdoor: temp === -32768 ? null : temp / 100,
    rooms: [],
    ...(v.getUint8(18) >= 64 &&
      v.getUint8(18) <= 96 && {
        comfort: v.getUint8(18) / 2 - 20,
        canSetComfort: v.getUint8(16) === 1 && v.getUint8(19) === 1,
      }),
    boostSeconds: v.getUint16(14, true),
    canControl: v.getUint8(16) === 1,
    ...([1, 2].includes(v.getUint8(17)) && {
      preheating: v.getUint8(17) === 2,
    }),
  });
  return { state, count: v.getUint8(8) };
}
export function bleRoom(v: DataView, previous: number): Room {
  if (v.byteLength !== 20) throw Error("Invalid BLE length");
  const room = v.getUint16(0, true),
    co2 = v.getUint16(2, true),
    temp = v.getInt16(4, true),
    rh = v.getUint16(6, true),
    pm = v.getUint16(8, true);
  if (
    room <= previous ||
    room > 8191 ||
    (co2 !== 0 && co2 < 200) ||
    (temp !== -32768 && (temp < -5000 || temp > 8500)) ||
    (rh !== 65535 && rh > 10000)
  )
    throw Error("Invalid BLE reading");
  return {
    room,
    co2: co2 || null,
    temperature: temp === -32768 ? null : temp / 100,
    humidity: rh === 65535 ? null : rh / 100,
    pm25: pm === 65535 ? null : pm / 10,
    ...(v.getUint8(10) === 1 && {
      measuredAt: Date.now() - v.getUint32(11, true),
      rssi: validSignal(v.getInt8(15)),
    }),
  };
}
export function boostCommand(minutes: number) {
  if (![0, 15, 30, 60].includes(minutes)) throw Error("Invalid duration");
  return Uint8Array.of(1, minutes);
}

export function comfortRaw(celsius: number) {
  if (!Number.isInteger(celsius * 2) || celsius < 12 || celsius > 28)
    throw Error("Invalid comfort temperature");
  return celsius * 2 + 40;
}
