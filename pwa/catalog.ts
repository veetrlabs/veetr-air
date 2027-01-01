// Device keys use the same zero-based slots and button bit as Control.
export const hub = 65535,
  unit = 65534,
  buttonBase = 32768;
export type Profile = { name: string; tags: string[]; model?: string };
export type Catalog = Record<number, Profile>;
export type Exchange = (request: Uint8Array) => Promise<Uint8Array>;
export function cleanTags(tags: string[]) {
  const unique = new Map<string, string>();
  for (const raw of tags) {
    const tag = raw.trim().normalize("NFC");
    if (tag && !unique.has(tag.toLowerCase()))
      unique.set(tag.toLowerCase(), tag);
  }
  return [...unique.values()];
}
export function encodeProfile({ name, tags, model }: Profile) {
  const enc = new TextEncoder();
  // Version the unit record separately. Ordinary devices retain their original format.
  const fields = [name, ...tags];
  if (model !== undefined) {
    if (!/^[a-z0-9-]{0,32}$/.test(model)) throw Error("Invalid model");
    fields.unshift("@unit/1/" + model);
  }
  const data = enc.encode(fields.join("\t"));
  if (
    !name.trim() ||
    [name, ...tags].some((v) => /[\x00-\x1f\x7f]/.test(v) || !v.trim()) ||
    enc.encode(name).length > 72 ||
    data.length > 240
  )
    throw Error("Invalid profile");
  return data;
}
export async function writeProfile(
  exchange: Exchange,
  id: number,
  profile: Profile,
) {
  const raw = encodeProfile(profile);
  for (let offset = 0; offset < raw.length; offset += 15) {
    const part = raw.slice(offset, offset + 15);
    const reply = await exchange(
      Uint8Array.of(2, id & 255, id >> 8, raw.length, offset, ...part),
    );
    if (
      reply.length !== 2 ||
      reply[0] !== 2 ||
      reply[1] !== offset + part.length
    )
      throw Error("Profile not confirmed");
  }
}
export async function readCatalog(exchange: Exchange) {
  const items: Catalog = {};
  const decoder = new TextDecoder("utf-8", { fatal: true });
  for (let index = 0; index <= 98; index++) {
    let data = new Uint8Array(0),
      id = -1,
      size = -1;
    do {
      const reply = await exchange(Uint8Array.of(1, index, data.length));
      if (!data.length && reply.length === 1 && reply[0] === 0) return items;
      if (reply.length < 5 || reply[0] !== 1 || reply[4] !== data.length)
        throw Error("Invalid catalog");
      const key = reply[1] + 256 * reply[2];
      if (!data.length) {
        id = key;
        size = reply[3];
      }
      if (
        key !== id ||
        size !== reply[3] ||
        size > 240 ||
        reply.length !== 5 + Math.min(15, size - data.length) ||
        items[id]
      )
        throw Error("Invalid entry");
      data = Uint8Array.of(...data, ...reply.slice(5));
    } while (data.length < size);
    const fields = decoder.decode(data).split("\t");
    const model =
      id === unit &&
      fields.length > 1 &&
      /^@unit\/1\/[a-z0-9-]{0,32}$/.test(fields[0])
        ? fields.shift()!.slice(8)
        : undefined;
    const [name, ...tags] = fields;
    if (size) encodeProfile({ name, tags, model });
    items[id] = { name, tags: cleanTags(tags), model };
  }
  throw Error("Oversized catalog");
}

export function exportSettings(
  ids: number[],
  profile: (id: number) => Profile,
) {
  return JSON.stringify(
    {
      format: "veetr-air-settings",
      version: 1,
      devices: ids.map((id) => {
        const { name, tags, model } = profile(id);
        return { id, name, tags, ...(id === unit && { model: model ?? "" }) };
      }),
    },
    null,
    2,
  );
}
export function parseSettings(text: string) {
  if (text.length > 131072) throw Error("Too large");
  const file = JSON.parse(text);
  if (
    file?.format !== "veetr-air-settings" ||
    file.version !== 1 ||
    !Array.isArray(file.devices) ||
    !file.devices.length ||
    file.devices.length > 98
  )
    throw Error("Invalid file");
  const items: Catalog = {};
  for (const entry of file.devices) {
    const { id, name, tags, model } = entry;
    if (
      !Number.isInteger(id) ||
      id < 0 ||
      !(
        id < 8191 ||
        id === hub ||
        id === unit ||
        (id >= buttonBase && id < buttonBase + 8191)
      ) ||
      items[id] ||
      typeof name !== "string" ||
      !Array.isArray(tags) ||
      tags.some((x) => typeof x !== "string") ||
      (model !== undefined && (id !== unit || typeof model !== "string"))
    )
      throw Error("Invalid device");
    const value = { name, tags, model };
    encodeProfile(value);
    if (cleanTags(tags).length !== tags.length) throw Error("Duplicate tags");
    items[id] = value;
  }
  return items;
}
export function sameType(a: number, b: number) {
  if (a >= unit || b >= unit) return a === b;
  return a >= buttonBase === b >= buttonBase;
}
