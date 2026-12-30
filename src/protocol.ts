export type Room = {
  room: number;
  co2: number | null;
  temperature: number | null;
  humidity: number | null;
  pm25: number | null;
};
export type State = {
  thread: number;
  lan: number;
  mode: number;
  peak: number;
  requested: number;
  level_raw: number;
  rooms: Room[];
  buttons?: number;
};
export function status(line: string): State | null {
  const m = line.match(
    /^thread ([01]) lan ([01]) rooms (\d+) mode ([012]) peak (\d+) requested (\d+) actual (\d+) RAM (\d+)$/,
  );
  if (!m) return null;
  const [, thread, lan, , mode, peak, requested, level_raw] = m.map(Number);
  return { thread, lan, mode, peak, requested, level_raw, rooms: [] };
}
export function parseState(json: string): State {
  const s = JSON.parse(json);
  if (
    ![0, 1, 2].includes(s?.mode) ||
    ![s.thread, s.lan].every((v) => v === 0 || v === 1) ||
    ![s.peak, s.requested, s.level_raw].every(
      (v) => Number.isSafeInteger(v) && v >= 0,
    ) ||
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
