import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const SIZE = 1024;
const raw = Buffer.alloc(SIZE * (SIZE * 4 + 1));

function setPixel(x, y, r, g, b, a = 255) {
  if (x < 0 || x >= SIZE || y < 0 || y >= SIZE) return;
  const rowOffset = y * (SIZE * 4 + 1);
  const idx = rowOffset + 1 + x * 4;
  raw[idx] = r;
  raw[idx + 1] = g;
  raw[idx + 2] = b;
  raw[idx + 3] = a;
}

function fillRect(x0, y0, w, h, r, g, b, a = 255) {
  const x1 = Math.min(SIZE, Math.round(x0 + w));
  const y1 = Math.min(SIZE, Math.round(y0 + h));
  for (let y = Math.max(0, Math.round(y0)); y < y1; y++) {
    for (let x = Math.max(0, Math.round(x0)); x < x1; x++) {
      setPixel(x, y, r, g, b, a);
    }
  }
}

function fillTriangle(x1, y1, x2, y2, x3, y3, r, g, b) {
  const minX = Math.max(0, Math.floor(Math.min(x1, x2, x3)));
  const maxX = Math.min(SIZE - 1, Math.ceil(Math.max(x1, x2, x3)));
  const minY = Math.max(0, Math.floor(Math.min(y1, y2, y3)));
  const maxY = Math.min(SIZE - 1, Math.ceil(Math.max(y1, y2, y3)));

  const edge = (ax, ay, bx, by, px, py) => (px - ax) * (by - ay) - (py - ay) * (bx - ax);

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const w1 = edge(x1, y1, x2, y2, x + 0.5, y + 0.5);
      const w2 = edge(x2, y2, x3, y3, x + 0.5, y + 0.5);
      const w3 = edge(x3, y3, x1, y1, x + 0.5, y + 0.5);
      if ((w1 >= 0 && w2 >= 0 && w3 >= 0) || (w1 <= 0 && w2 <= 0 && w3 <= 0)) {
        setPixel(x, y, r, g, b, 255);
      }
    }
  }
}

// 1. Background (#231F1B)
for (let y = 0; y < SIZE; y++) {
  raw[y * (SIZE * 4 + 1)] = 0; // filter byte
  for (let x = 0; x < SIZE; x++) {
    setPixel(x, y, 0x23, 0x1f, 0x1b, 255);
  }
}

// 2. Bronze Classical Double Frame (#8E5320 / #C99562)
fillRect(72, 72, SIZE - 144, 8, 0x8e, 0x53, 0x20);
fillRect(72, SIZE - 80, SIZE - 144, 8, 0x8e, 0x53, 0x20);
fillRect(72, 72, 8, SIZE - 144, 0x8e, 0x53, 0x20);
fillRect(SIZE - 80, 72, 8, SIZE - 144, 0x8e, 0x53, 0x20);

fillRect(102, 102, SIZE - 204, 4, 0xc9, 0x95, 0x62);
fillRect(102, SIZE - 106, SIZE - 204, 4, 0xc9, 0x95, 0x62);
fillRect(102, 102, 4, SIZE - 204, 0xc9, 0x95, 0x62);
fillRect(SIZE - 106, 102, 4, SIZE - 204, 0xc9, 0x95, 0x62);

// 3. Ivory Stoa Temple Pediment & Entablature (#FAF7F2)
fillTriangle(512, 228, 224, 344, 800, 344, 0xfa, 0xf7, 0xf2);
fillTriangle(512, 254, 294, 332, 730, 332, 0x8e, 0x53, 0x20);
fillRect(236, 356, 552, 34, 0xfa, 0xf7, 0xf2);

// 4. Four Doric Columns
const colCenters = [312, 444, 580, 712];
for (const cx of colCenters) {
  fillRect(cx - 32, 398, 64, 16, 0xe8, 0xe0, 0xd2); // capital
  fillRect(cx - 24, 414, 48, 306, 0xfa, 0xf7, 0xf2); // shaft
  fillRect(cx - 8, 424, 4, 286, 0xd8, 0xcd, 0xbc); // fluting left
  fillRect(cx + 4, 424, 4, 286, 0xd8, 0xcd, 0xbc); // fluting right
  fillRect(cx - 32, 720, 64, 16, 0xe8, 0xe0, 0xd2); // base
}

// 5. Stepped Stylobate Base
fillRect(232, 738, 560, 26, 0xfa, 0xf7, 0xf2);
fillRect(204, 770, 616, 28, 0xc9, 0x95, 0x62);

// CRC32 & PNG Chunk Encoder
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(SIZE, 0);
ihdr.writeUInt32BE(SIZE, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 6; // RGBA
ihdr[10] = 0;
ihdr[11] = 0;
ihdr[12] = 0;

const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const idat = zlib.deflateSync(raw, { level: 9 });
const png = Buffer.concat([
  signature,
  chunk("IHDR", ihdr),
  chunk("IDAT", idat),
  chunk("IEND", Buffer.alloc(0)),
]);

const outPath = path.resolve(
  import.meta.dirname,
  "../apps/mobile/src-tauri/app-icon.png"
);
fs.writeFileSync(outPath, png);
console.log(`Generated ${outPath} (${png.length} bytes)`);
