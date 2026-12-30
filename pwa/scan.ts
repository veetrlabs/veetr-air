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
    const phase = pass % 8;
    const enhance = phase % 2 === 1;
    const crop = enhance
      ? side * 0.62
      : [side * 0.62, 0, side * 0.32, side][phase / 2];
    const sw = crop || w,
      sh = crop || h;
    const scale = enhance
      ? 288 / sw
      : Math.min(1200 / Math.max(sw, sh), crop ? 2 : 1);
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
    if (
      enhance &&
      !separate(
        pixels.data,
        width,
        [5, 4, 7, 3][phase >> 1],
        [0.07, 0.15, 0.03, 0.24][phase >> 1],
      )
    )
      return;
    return decode(pixels.data, width, height, {
      inversionAttempts: "dontInvert",
    })?.data;
  };
}

// Blur fills narrow white gaps in printed codes. Work at a fixed scale
// and compare each pixel to its neighbours roughly one QR module away.
function separate(data: Uint8ClampedArray, w: number, r: number, bias: number) {
  const smooth = new Float32Array(w * w);
  const hist = new Uint32Array(256);
  for (let y = 1; y < w - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      let sum = 0;
      for (let j = i - w; j <= i + w; j += w)
        for (let k = j - 1; k <= j + 1; k++) sum += data[4 * k + 1];
      smooth[i] = sum / 9;
      hist[Math.round(smooth[i])]++;
    }
  function percentile(fraction: number) {
    let count = (w - 2) ** 2 * fraction;
    for (let i = 0; i < 256; i++) if ((count -= hist[i]) <= 0) return i;
    return 255;
  }
  const dark = percentile(0.05),
    light = percentile(0.9);
  if (light - dark < 15) return false;
  const threshold = dark + (light - dark) * bias;
  data.fill(255);
  for (let y = r + 1; y < w - r - 1; y++)
    for (let x = r + 1; x < w - r - 1; x++) {
      const i = y * w + x;
      const neighbours =
        (smooth[i - r] +
          smooth[i + r] +
          smooth[i - w * r] +
          smooth[i + w * r]) /
        4;
      if (2 * smooth[i] - neighbours < threshold)
        data.fill(0, 4 * i, 4 * i + 3);
    }
  return true;
}
