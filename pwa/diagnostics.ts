import type { State } from "./protocol";
export function diagnostics() {
  const log: string[] = [];
  let last = "",
    uptime: number | undefined,
    stamp = 0;
  function add(message: string) {
    log.push(new Date().toISOString() + " " + message);
    if (log.length > 120) log.shift();
  }
  function event(
    name:
      | "usb"
      | "ble"
      | "lost"
      | "closed"
      | "failed"
      | "reboot"
      | "update"
      | "rejected"
      | "confirmed"
      | "rollback",
  ) {
    add(name);
    last = "";
    uptime = undefined;
  }
  function snapshot(s: State) {
    const i = s.info;
    const count = s.rooms.filter((r) => s.thread && r.co2 != null).length;
    const dbm = s.rooms.flatMap((r) => (r.rssi != null ? [r.rssi] : []));
    const reboot = i && uptime !== undefined && i.uptime < uptime;
    uptime = i?.uptime;
    const status = `thread=${s.thread} lan=${s.lan} reporting=${count}/${s.rooms.length} flags=${i?.flags ?? "-"}`;
    if (!reboot && status === last && Date.now() - stamp < 60000) return;
    stamp = Date.now();
    last = status;
    const detail = i
      ? ` hw=${i.profile || i.model} fw=${i.version} uptime_s=${i.uptime} reset=${i.reason} heap_B=${i.heap}/${i.total ?? "-"}`
      : "";
    add(
      (reboot ? "restart " : "") +
        status +
        detail +
        (dbm.length ? " weakest_dBm=" + Math.min(...dbm) : ""),
    );
  }
  return {
    event,
    snapshot,
    text: () => log.join("\n"),
  };
}
