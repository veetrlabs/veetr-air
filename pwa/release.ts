export type Release = {
  profile: string;
  version: number;
  size: number;
  sha256: string;
  signature: string;
};
export function manifest(raw: unknown, profile: string): Release | null {
  if (!Array.isArray(raw) || !/^C28-H[48]$/.test(profile))
    throw Error("Invalid manifest");
  if (!raw.length) return null;
  const matches = raw.filter((r) => r?.profile === profile);
  const r = matches[0];
  if (
    matches.length !== 1 ||
    !Number.isSafeInteger(r.version) ||
    r.version < 8 ||
    r.version > 999999999 ||
    !Number.isSafeInteger(r.size) ||
    r.size < 144 ||
    r.size > 0x1e0000 ||
    typeof r.sha256 !== "string" ||
    !/^[a-f0-9]{64}$/.test(r.sha256) ||
    typeof r.signature !== "string" ||
    !/^[A-Za-z0-9+/]{88,100}={0,2}$/.test(r.signature)
  )
    throw Error("Invalid release");
  return r;
}
export async function fetchImage(r: Release, signal: AbortSignal) {
  const response = await fetch(`/firmware/${r.profile}-${r.version}.bin`, {
    signal,
    cache: "no-store",
    redirect: "error",
  });
  if (!response.ok) throw Error("Download failed");
  const image = new Uint8Array(await response.arrayBuffer());
  const hash = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", image)),
    (n) => n.toString(16).padStart(2, "0"),
  ).join("");
  if (image.length !== r.size || hash !== r.sha256)
    throw Error("Image mismatch");
  return image;
}
export async function transfer(
  r: Release,
  image: Uint8Array,
  exchange: (line: string, reply: string) => Promise<void>,
  progress: (percent: number) => void,
) {
  if (image.length !== r.size) throw Error("Missing image");
  await exchange(
    `fw begin ${r.version} ${r.size} ${r.sha256} ${r.signature}`,
    "fw next 0",
  );
  let last = 0;
  for (let pos = 0; pos < image.length; pos += 180) {
    const chunk = image.subarray(pos, pos + 180);
    const end = pos + chunk.length;
    await exchange(
      `fw data ${pos} ${btoa(String.fromCharCode(...chunk))}`,
      "fw next " + end,
    );
    const percent = Math.floor((100 * end) / image.length);
    if (percent !== last) progress((last = percent));
  }
  await exchange("fw end", "fw reboot");
}
