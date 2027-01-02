import type { Point } from "./history";

export interface Archive {
  state: "loading" | "ready" | "error";
  points: Point[];
}

// The H2 USB protocol sends "minutes v1". Pull newest
// pages first, with one outstanding request and a bounded retry on lost lines.
export function minuteReader(
  send: (s: string) => Promise<void>,
  publish: (a: Archive) => void,
) {
  let first = 0,
    through = 0,
    target = 0,
    floor = 0,
    attempts = 0,
    sent = 0;
  let points: Point[] = [];
  const batch = new Map<number, Point>();
  function fail() {
    first = 0;
    publish({ state: "error", points });
  }
  function request() {
    if (++attempts > 3) {
      fail();
      return;
    }
    sent = Date.now();
    batch.clear();
    void send("minutes " + first).catch(fail);
  }
  return (line: string) => {
    const status = /^minutes v1 (\d{1,10}) ([01])$/.exec(line);
    if (status) {
      if (status[2] === "0") {
        fail();
        return;
      }
      if (first) {
        if (Date.now() - sent > 3500) request();
        return;
      }
      const utc = +status[1];
      if (!utc || Math.abs(Date.now() / 1000 - utc) > 120) {
        publish({ state: "loading", points });
        return;
      }
      target = Math.floor(utc / 60);
      if (
        through === target &&
        Math.floor((points.at(-1)?.time ?? 0) / 60000) === target
      )
        return;
      floor = Math.max(through, target - 2880);
      first = target - 31;
      attempts = 0;
      if (!through) publish({ state: "loading", points });
      request();
      return;
    }
    if (!first) return;
    const row =
      /^minute (\d{10}) (\d{1,5}) (-?\d{1,5}) (\d{1,5}) (\d{1,5}) (-?\d{1,3})(?: (2))?$/.exec(
        line,
      );
    if (row) {
      const [, utc, co2, temp, rh, pm, rssi] = row.map(Number);
      const minute = Math.floor(utc / 60);
      if (minute < first || minute >= first + 32 || !co2 || co2 > 65535) return;
      const room = row[7] ? 2 : 1;
      const previous = batch.get(minute);
      batch.set(minute, {
        time: Math.min(previous?.time ?? Infinity, utc * 1000),
        peak: Math.max(previous?.peak ?? 0, co2),
        rooms: {
          ...previous?.rooms,
          [room]: {
            room,
            recordedAt: utc * 1000,
            co2,
            temperature: temp === -32768 ? null : temp / 100,
            humidity: rh === 65535 ? null : rh / 100,
            pm25: pm === 65535 ? null : pm / 10,
            rssi: rssi === 127 ? undefined : rssi,
          },
        },
        supply: null,
        extract: null,
        outdoor: null,
        outdoorHumidity: null,
      });
      return;
    }
    const end = /^minutes end (\d+) (\d+) ([01])$/.exec(line);
    if (!end || +end[1] !== first) return;
    if (end[3] === "0") {
      fail();
      return;
    }
    const received = [...batch.values()].reduce(
      (n, point) => n + Object.keys(point.rooms).length,
      0,
    );
    if (+end[2] !== received) {
      request();
      return;
    }
    const chunk = [...batch.values()].sort((a, b) => a.time - b.time);
    points = chunk.concat(
      points.filter(
        (p) => p.time >= first * 60000 + 32 * 60000 || p.time < first * 60000,
      ),
    );
    if (first > floor) {
      first -= 32;
      attempts = 0;
      request();
      return;
    }
    first = 0;
    through = target;
    points = points
      .filter((p) => p.time >= (target - 2880) * 60000)
      .sort((a, b) => a.time - b.time);
    publish({ state: "ready", points });
  };
}

export function archiveCsv(points: Point[]) {
  const dual = points.some((p) => p.rooms[2]);
  return (
    [
      "utc,co2_ppm,temperature_C,humidity_percent,pm25_ug_m3,thread_dBm" +
        (dual ? ",sensor" : ""),
      ...points.flatMap((p) =>
        Object.values(p.rooms).map((r) =>
          [
            new Date(r.recordedAt ?? p.time).toISOString(),
            r.co2,
            r.temperature,
            r.humidity,
            r.pm25,
            r.rssi,
            ...(dual ? [r.room] : []),
          ].join(","),
        ),
      ),
    ].join("\r\n") + "\r\n"
  );
}

// A sleeping browser can leave gaps even inside the last live hour.
// Prefer the higher-resolution stream where present, and fill uncovered minutes.
export function mergeMinutes(stored: Point[], live: Point[], cutoff: number) {
  const merged: Point[] = [];
  let i = 0;
  for (const sample of stored) {
    while (i < live.length && live[i].time < sample.time)
      merged.push(live[i++]);
    if (
      (live[i]?.time ?? Infinity) - sample.time > 5000 &&
      sample.time - (live[i - 1]?.time ?? -Infinity) > 5000
    )
      merged.push(sample);
  }
  return merged.concat(live.slice(i)).filter((p) => p.time >= cutoff);
}
