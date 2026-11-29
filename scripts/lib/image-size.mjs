/**
 * Reads the pixel size of an image without any dependency.
 *
 * The build writes width/height attributes on every gallery <img> so the
 * browser can reserve the space before the file arrives (no layout shift).
 * Supported: JPEG (including EXIF rotation), PNG, GIF, WebP, AVIF and SVG.
 * Returns null when the format is unknown; the gallery still works then.
 */

import { readFile } from "node:fs/promises";

export async function imageSize(file) {
  const buf = await readFile(file);
  return (
    png(buf) || gif(buf) || jpeg(buf) || webp(buf) || avif(buf) || svg(buf) || null
  );
}

function png(buf) {
  if (buf.length < 24 || buf.readUInt32BE(0) !== 0x89504e47) return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

function gif(buf) {
  if (buf.length < 10 || buf.toString("ascii", 0, 3) !== "GIF") return null;
  return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
}

function jpeg(buf) {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let offset = 2;
  let orientation = 1;
  while (offset + 9 < buf.length) {
    if (buf[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buf[offset + 1];
    const length = buf.readUInt16BE(offset + 2);
    // APP1: EXIF block, where the camera stores the rotation.
    if (marker === 0xe1 && buf.toString("ascii", offset + 4, offset + 8) === "Exif") {
      orientation = exifOrientation(buf.subarray(offset + 10, offset + 2 + length)) || 1;
    }
    // SOF0..SOF15 hold the frame size (except DHT, JPG and DAC markers).
    const isSof = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
    if (isSof) {
      const height = buf.readUInt16BE(offset + 5);
      const width = buf.readUInt16BE(offset + 7);
      // Orientations 5 to 8 are rotated by 90 degrees: browsers swap the axes.
      return orientation >= 5 ? { width: height, height: width } : { width, height };
    }
    offset += 2 + length;
  }
  return null;
}

function exifOrientation(tiff) {
  if (tiff.length < 14) return null;
  const little = tiff.toString("ascii", 0, 2) === "II";
  const u16 = (o) => (little ? tiff.readUInt16LE(o) : tiff.readUInt16BE(o));
  const u32 = (o) => (little ? tiff.readUInt32LE(o) : tiff.readUInt32BE(o));
  const ifd = u32(4);
  if (ifd + 2 > tiff.length) return null;
  const entries = u16(ifd);
  for (let i = 0; i < entries; i += 1) {
    const entry = ifd + 2 + i * 12;
    if (entry + 12 > tiff.length) break;
    if (u16(entry) === 0x0112) return u16(entry + 8);
  }
  return null;
}

function webp(buf) {
  if (buf.length < 30 || buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WEBP") {
    return null;
  }
  const chunk = buf.toString("ascii", 12, 16);
  if (chunk === "VP8 ") {
    return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
  }
  if (chunk === "VP8L") {
    const bits = buf.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (chunk === "VP8X") {
    return { width: buf.readUIntLE(24, 3) + 1, height: buf.readUIntLE(27, 3) + 1 };
  }
  return null;
}

function avif(buf) {
  if (buf.length < 16 || buf.toString("ascii", 4, 8) !== "ftyp") return null;
  // The largest "ispe" (image spatial extents) box is the main picture.
  let best = null;
  let index = buf.indexOf("ispe");
  while (index !== -1 && index + 16 <= buf.length) {
    const width = buf.readUInt32BE(index + 8);
    const height = buf.readUInt32BE(index + 12);
    if (!best || width * height > best.width * best.height) best = { width, height };
    index = buf.indexOf("ispe", index + 4);
  }
  return best;
}

function svg(buf) {
  const head = buf.toString("utf8", 0, Math.min(buf.length, 2048));
  if (!/<svg[\s>]/i.test(head)) return null;
  const tag = head.match(/<svg[^>]*>/i)?.[0] ?? "";
  const viewBox = tag.match(/viewBox\s*=\s*["']\s*[\d.+-]+[\s,]+[\d.+-]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
  if (viewBox) return { width: Math.round(+viewBox[1]), height: Math.round(+viewBox[2]) };
  const width = tag.match(/\swidth\s*=\s*["']([\d.]+)/i);
  const height = tag.match(/\sheight\s*=\s*["']([\d.]+)/i);
  if (width && height) return { width: Math.round(+width[1]), height: Math.round(+height[1]) };
  return null;
}
