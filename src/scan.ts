import decode from "jsqr";

export function scanner() {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  return (image: HTMLVideoElement | ImageBitmap, pass: number) => {
    const w =
      image instanceof HTMLVideoElement ? image.videoWidth : image.width;
    const h =
      image instanceof HTMLVideoElement ? image.videoHeight : image.height;
    const side = Math.min(w, h);
    const crop = [side * 0.62, 0, side * 0.32, side][pass % 4];
    const sw = crop || w,
      sh = crop || h;
    const scale = Math.min(1200 / Math.max(sw, sh), crop ? 2 : 1);
    canvas.width = Math.round(sw * scale);
    canvas.height = Math.round(sh * scale);
    const { width, height } = canvas;
    ctx.drawImage(
      image,
      (w - sw) / 2,
      (h - sh) / 2,
      sw,
      sh,
      0,
      0,
      width,
      height,
    );
    const pixels = ctx.getImageData(0, 0, width, height);
    return decode(pixels.data, width, height, {
      inversionAttempts: "dontInvert",
    })?.data;
  };
}
