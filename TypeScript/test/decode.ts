import { deepStrictEqual, strictEqual } from "assert";
import { decode, encode } from "../src";
import { decode83 } from "../src/base83";
import { decodeDC, decodeAC, lookupSRGB } from "../src/decode";
import { linearTosRGB, sRGBToLinear } from "../src/utils";

// Keep the original nested sums as a reference for the separable decoder.
function simpledecode(
  blurhash: string,
  width: number,
  height: number,
  punch?: number
) {
  const size = decode83(blurhash[0]);
  const numX = (size % 9) + 1;
  const numY = Math.floor(size / 9) + 1;
  const maximum = ((decode83(blurhash[1]) + 1) / 166) * (punch | 1);
  const colors = [decodeDC(decode83(blurhash.substring(2, 6)))];
  for (let i = 6; i < blurhash.length; i += 2) {
    colors.push(decodeAC(decode83(blurhash.substring(i, i + 2)), maximum));
  }

  const bytesPerRow = width * 4;
  const pixels = new Uint8ClampedArray(bytesPerRow * height);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r = 0;
      let g = 0;
      let b = 0;

      for (let j = 0; j < numY; j++) {
        const basisY = Math.cos((Math.PI * y * j) / height);
        for (let i = 0; i < numX; i++) {
          const basis = Math.cos((Math.PI * x * i) / width) * basisY;
          const color = colors[i + j * numX];
          r += color[0] * basis;
          g += color[1] * basis;
          b += color[2] * basis;
        }
      }

      let intR = linearTosRGB(r);
      let intG = linearTosRGB(g);
      let intB = linearTosRGB(b);

      pixels[4 * x + 0 + y * bytesPerRow] = intR;
      pixels[4 * x + 1 + y * bytesPerRow] = intG;
      pixels[4 * x + 2 + y * bytesPerRow] = intB;
      pixels[4 * x + 3 + y * bytesPerRow] = 255; // alpha
    }
  }
  return pixels;
}

// Check both sides of every rounding threshold against the original conversion.
for (let byte = 0; byte < 255; byte++) {
  const edge = sRGBToLinear(byte + 0.5);
  for (const v of [edge - Number.EPSILON, edge, edge + Number.EPSILON]) {
    strictEqual(lookupSRGB(v), linearTosRGB(v), `linear value ${v}`);
  }
}

const image = Uint8ClampedArray.from(
  { length: 17 * 13 * 4 },
  (_, i) => (i * 73 + (i >> 3)) & 255
);
let checks = 0;
for (let x = 1; x <= 9; x++) {
  for (let y = 1; y <= 9; y++) {
    const hash = encode(image, 17, 13, x, y);
    for (const [w, h] of [
      [0, 0],
      [1, 1],
      [1, 7],
      [9, 1],
      [13, 7],
      [16, 16],
    ]) {
      for (const punch of [undefined, 3]) {
        deepStrictEqual(
          decode(hash, w, h, punch),
          simpledecode(hash, w, h, punch),
          `${x}x${y} components, ${w}x${h} pixels, punch ${punch}`
        );
        checks++;
      }
    }
  }
}
console.log(`${checks} decodes matched simpledecode byte for byte.`);
