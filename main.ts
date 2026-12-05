// Funniest Screenshot On Your Phone — entry program.
//
// Draws, fully deterministically, a fake phone lock screen on a brutal
// crypto crash day: status bar at 23:30 with 1% battery, a stack of
// notifications, and a huge red -47% portfolio widget. Pure Node standard
// library only: a hand-written PNG encoder (CRC32, zlib, filter 0) and a
// hand-defined 5x7 pixel font. No network, no clock, no randomness, no
// external assets — two runs write byte-identical files.
//
// Run: node main.ts   (writes entry.png into $MAKEFUN_OUTPUT_DIR or output/)

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

const W = 768;
const H = 1024;

// ------------------------------------------------------------------ canvas
type RGB = [number, number, number];
const px = new Uint8Array(W * H * 3);

function put(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}

function fillRect(x0: number, y0: number, w: number, h: number, c: RGB): void {
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) put(x, y, c);
  }
}

function fillDisc(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r * r) put(x, y, c);
    }
  }
}

function strokeLine(x0: number, y0: number, x1: number, y1: number, c: RGB, t = 1): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(x0 + ((x1 - x0) * i) / steps);
    const y = Math.round(y0 + ((y1 - y0) * i) / steps);
    for (let dy = 0; dy < t; dy++) for (let dx = 0; dx < t; dx++) put(x + dx, y + dy, c);
  }
}

function fillCard(x0: number, y0: number, w: number, h: number, r: number, c: RGB, edge: RGB): void {
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      const cx = Math.max(x0 + r, Math.min(x, x0 + w - 1 - r));
      const cy = Math.max(y0 + r, Math.min(y, y0 + h - 1 - r));
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r * r) put(x, y, c);
    }
  }
  for (let x = x0 + r; x < x0 + w - r; x++) {
    put(x, y0, edge);
    put(x, y0 + h - 1, edge);
  }
}

// ------------------------------------------------------------- 5x7 font
// Each glyph: 5 columns, each column a 7-bit value, bit 0 = TOP row.
const FONT: Record<string, number[]> = {
  "0": [0x3e, 0x51, 0x49, 0x45, 0x3e], "1": [0x00, 0x42, 0x7f, 0x40, 0x00],
  "2": [0x42, 0x61, 0x51, 0x49, 0x46], "3": [0x21, 0x41, 0x45, 0x4b, 0x31],
  "4": [0x18, 0x14, 0x12, 0x7f, 0x10], "5": [0x27, 0x45, 0x45, 0x45, 0x39],
  "6": [0x3c, 0x4a, 0x49, 0x49, 0x30], "7": [0x01, 0x71, 0x09, 0x05, 0x03],
  "8": [0x36, 0x49, 0x49, 0x49, 0x36], "9": [0x06, 0x49, 0x49, 0x29, 0x1e],
  A: [0x7e, 0x11, 0x11, 0x11, 0x7e], B: [0x7f, 0x49, 0x49, 0x49, 0x36],
  C: [0x3e, 0x41, 0x41, 0x41, 0x22], D: [0x7f, 0x41, 0x41, 0x22, 0x1c],
  E: [0x7f, 0x49, 0x49, 0x49, 0x41], F: [0x7f, 0x09, 0x09, 0x09, 0x01],
  G: [0x3e, 0x41, 0x49, 0x49, 0x7a], H: [0x7f, 0x08, 0x08, 0x08, 0x7f],
  I: [0x00, 0x41, 0x7f, 0x41, 0x00], J: [0x20, 0x41, 0x41, 0x3f, 0x01],
  K: [0x7f, 0x08, 0x14, 0x22, 0x41], L: [0x7f, 0x40, 0x40, 0x40, 0x40],
  M: [0x7f, 0x02, 0x0c, 0x02, 0x7f], N: [0x7f, 0x04, 0x08, 0x10, 0x7f],
  O: [0x3e, 0x41, 0x41, 0x41, 0x3e], P: [0x7f, 0x09, 0x09, 0x09, 0x06],
  Q: [0x3e, 0x41, 0x51, 0x21, 0x5e], R: [0x7f, 0x09, 0x19, 0x29, 0x46],
  S: [0x46, 0x49, 0x49, 0x49, 0x31], T: [0x01, 0x01, 0x7f, 0x01, 0x01],
  U: [0x3f, 0x40, 0x40, 0x40, 0x3f], V: [0x1f, 0x20, 0x40, 0x20, 0x1f],
  W: [0x3f, 0x40, 0x38, 0x40, 0x3f], X: [0x63, 0x14, 0x08, 0x14, 0x63],
  Y: [0x03, 0x04, 0x78, 0x04, 0x03], Z: [0x61, 0x51, 0x49, 0x45, 0x43],
  " ": [0, 0, 0, 0, 0], ".": [0x00, 0x60, 0x60, 0x00, 0x00],
  ",": [0x00, 0x50, 0x30, 0x00, 0x00], ":": [0x00, 0x36, 0x36, 0x00, 0x00],
  "%": [0x23, 0x13, 0x08, 0x64, 0x62], "-": [0x08, 0x08, 0x08, 0x08, 0x08],
  "+": [0x08, 0x08, 0x3e, 0x08, 0x08], $: [0x14, 0x7f, 0x14, 0x7f, 0x14],
  "!": [0x00, 0x00, 0x5f, 0x00, 0x00], "?": [0x02, 0x01, 0x51, 0x09, 0x06],
  "'": [0x00, 0x03, 0x00, 0x00, 0x00], "(": [0x00, 0x1c, 0x22, 0x41, 0x00],
  ")": [0x00, 0x41, 0x22, 0x1c, 0x00], "/": [0x20, 0x10, 0x08, 0x04, 0x02],
  _: [0x40, 0x40, 0x40, 0x40, 0x40], "=": [0x14, 0x14, 0x14, 0x14, 0x14],
  "<": [0x08, 0x14, 0x22, 0x41, 0x00], ">": [0x00, 0x41, 0x22, 0x14, 0x08],
  "&": [0x36, 0x49, 0x55, 0x22, 0x50], "*": [0x14, 0x08, 0x3e, 0x08, 0x14],
  '"': [0x00, 0x03, 0x00, 0x03, 0x00],
};

function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}

function drawText(x: number, y: number, s: string, scale: number, c: RGB): void {
  const up = s.toUpperCase();
  for (let ci = 0; ci < up.length; ci++) {
    const glyph = FONT[up[ci]] ?? FONT["?"];
    for (let col = 0; col < 5; col++) {
      for (let row = 0; row < 7; row++) {
        if ((glyph[col] >> row) & 1) {
          fillRect(x + (ci * 6 + col) * scale, y + row * scale, scale, scale, c);
        }
      }
    }
  }
}

function drawTextCentered(y: number, s: string, scale: number, c: RGB): void {
  drawText(Math.round((W - textWidth(s, scale)) / 2), y, s, scale, c);
}

function wrapLines(s: string, scale: number, maxW: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const cand = cur ? cur + " " + w : w;
    if (textWidth(cand, scale) <= maxW || !cur) cur = cand;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// ------------------------------------------------------------ PNG encoder
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}
function encodePng(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ------------------------------------------------------------------ palette
const WHITE: RGB = [255, 255, 255];
const DIM: RGB = [176, 184, 205];
const FAINT: RGB = [128, 134, 158];
const RED: RGB = [235, 64, 52];
const CARD: RGB = [26, 32, 52];
const CARD_EDGE: RGB = [58, 68, 96];

// ------------------------------------------------------- scene components
function drawWallpaper(): void {
  for (let y = 0; y < H; y++) {
    const t = y / (H - 1);
    fillRect(0, y, W, 1, [
      Math.round(12 + 30 * t),
      Math.round(18 + 8 * t),
      Math.round(44 + 30 * t),
    ]);
  }
  fillDisc(620, 140, 120, [24, 30, 66]);
  fillDisc(90, 900, 150, [20, 26, 58]);
  fillDisc(700, 820, 90, [30, 22, 60]);
}

function drawStatusBar(): void {
  drawText(28, 14, "23:30", 2, WHITE);
  drawText(548, 16, "5G", 2, WHITE);
  for (let i = 0; i < 4; i++) {
    fillRect(600 + i * 9, 30 - i * 4, 6, 8 + i * 4, WHITE);
  }
  // Battery outline, a 1% red sliver inside, nub, and the "1%" label.
  fillRect(640, 16, 44, 20, [0, 0, 0]);
  fillRect(642, 18, 40, 16, [40, 44, 66]);
  fillRect(644, 20, 2, 12, RED);
  fillRect(684, 22, 3, 8, WHITE);
  drawText(692, 16, "1%", 2, RED);
}

function drawLockClock(): void {
  drawTextCentered(96, "23:30", 11, WHITE);
  drawTextCentered(196, "SATURDAY, 6 DECEMBER", 2, DIM);
  drawTextCentered(226, "BATTERY 1% - CHARGE ME OR ELSE", 2, [255, 120, 110]);
}

interface Note {
  app: string;
  time: string;
  body: string;
  icon: RGB;
  letter: string;
}

function drawNotificationCard(y: number, n: Note): void {
  fillCard(24, y, 720, 96, 20, CARD, CARD_EDGE);
  fillCard(44, y + 20, 56, 56, 14, n.icon, n.icon);
  const lw = textWidth(n.letter, 3);
  drawText(44 + 28 - Math.round(lw / 2), y + 20 + 28 - 10, n.letter, 3, WHITE);
  drawText(116, y + 16, n.app, 2, FAINT);
  drawText(728 - textWidth(n.time, 2), y + 16, n.time, 2, FAINT);
  const lines = wrapLines(n.body, 2, 596);
  lines.forEach((ln, i) => drawText(116, y + 42 + i * 20, ln, 2, WHITE));
}

function drawNotificationStack(): void {
  const notes: Note[] = [
    { app: "COINTRACK", time: "NOW", body: "Your portfolio is down 47%.", icon: [240, 180, 40], letter: "C" },
    { app: "BCA MOBILE", time: "23:28", body: "Insufficient funds. Balance: Rp12.000", icon: [40, 120, 240], letter: "B" },
    { app: "CLOCK", time: "23:00", body: "Alarm: Wake up. The market did not.", icon: [120, 120, 130], letter: "A" },
    { app: "MOM", time: "22:41", body: "Did you buy Bitcoin again? Call me.", icon: [220, 90, 160], letter: "M" },
  ];
  let y = 300;
  for (const n of notes) {
    drawNotificationCard(y, n);
    y += 112;
  }
}

function drawPortfolioWidget(y: number): void {
  fillCard(24, y, 720, 168, 20, CARD, CARD_EDGE);
  drawText(48, y + 18, "PORTFOLIO TODAY", 2, FAINT);
  drawText(48, y + 48, "-47%", 10, RED);
  drawText(48, y + 128, "-$1,284.00  -  ALL TIME LOW", 2, DIM);
  const pts: [number, number][] = [
    [420, y + 40], [470, y + 52], [520, y + 46], [570, y + 78],
    [620, y + 70], [670, y + 108], [700, y + 128],
  ];
  for (let i = 0; i < pts.length - 1; i++) {
    strokeLine(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], RED, 4);
  }
  for (const [x, py] of pts) fillDisc(x, py, 5, RED);
}

function drawBottomBar(): void {
  drawTextCentered(964, "SCREENSHOT 23:30 - BATTERY 1% - MORALE 0%", 2, DIM);
  fillCard(324, 992, 120, 8, 4, [200, 204, 216], [200, 204, 216]);
}

// ------------------------------------------------- compose + write (order:
// wallpaper, portfolio widget, notifications, lock clock, status bar, bottom)
function main(): void {
  drawWallpaper();
  drawPortfolioWidget(756);
  drawNotificationStack();
  drawLockClock();
  drawStatusBar();
  drawBottomBar();

  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? join(process.cwd(), "output");
  mkdirSync(outDir, { recursive: true });
  const png = encodePng();
  writeFileSync(join(outDir, "entry.png"), png);
  console.log(`wrote ${join(outDir, "entry.png")} ${W}x${H} ${png.length} bytes`);
}

main();
