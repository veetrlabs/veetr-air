import type { State } from "./protocol";
export function reporting(s: State) {
  return s.thread ? s.rooms.filter((r) => r.co2 != null).length : 0;
}
export function monitor() {
  let last: number | undefined,
    wasGood = false,
    lastUptime: number | undefined,
    minHeap: number | undefined;
  const intervals: {
    start: number;
    end: number;
    online: boolean;
    drop: boolean;
  }[] = [];
  function observe(s: State, at: number) {
    const heap = s.info?.heap,
      uptime = s.info?.uptime;
    if (uptime != null && lastUptime != null && uptime < lastUptime) {
      minHeap = undefined;
      last = undefined;
    }
    lastUptime = uptime;
    if (heap != null) minHeap = Math.min(minHeap ?? heap, heap);
    const good = reporting(s) === s.rooms.length;
    if (s.rooms.length && last != null && at > last && at - last <= 16000) {
      const drop = wasGood && !good;
      const prev = intervals.at(-1);
      if (prev && prev.end === last && prev.online === wasGood && !prev.drop) {
        prev.end = at;
        prev.drop = drop;
      } else intervals.push({ start: last, end: at, online: wasGood, drop });
    }
    last = s.rooms.length ? at : undefined;
    wasGood = good;
    while (intervals.length && intervals[0].end <= at - 86400000)
      intervals.shift();
  }
  function summary(at: number) {
    let duration = 0,
      available = 0,
      drops = 0;
    for (const entry of intervals) {
      const ms = Math.max(0, entry.end - Math.max(entry.start, at - 86400000));
      duration += ms;
      if (entry.online) available += ms;
      if (ms && entry.drop) drops++;
    }
    return {
      seconds: Math.floor(duration / 1000),
      percent: duration ? (available * 100) / duration : undefined,
      drops,
      minHeap,
    };
  }
  return {
    observe,
    summary,
    gap: () => {
      last = undefined;
    },
  };
}
