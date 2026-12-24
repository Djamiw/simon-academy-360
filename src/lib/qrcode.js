// Minimal QR Code encoder (byte mode, error correction level M, versions 1 to 6).
// Pure JS, no dependency, usable on the server and in the browser.

const VERSIONS = [
  null,
  { size: 21, data: 16, ec: 10, blocks: [[1, 16]] },
  { size: 25, data: 28, ec: 16, blocks: [[1, 28]] },
  { size: 29, data: 44, ec: 26, blocks: [[1, 44]] },
  { size: 33, data: 64, ec: 18, blocks: [[2, 32]] },
  { size: 37, data: 86, ec: 24, blocks: [[2, 43]] },
  { size: 41, data: 108, ec: 16, blocks: [[4, 27]] },
];

const ALIGN = {
  2: [6, 18],
  3: [6, 22],
  4: [6, 26],
  5: [6, 30],
  6: [6, 34],
};

const GF_EXP = new Array(512);
const GF_LOG = new Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) GF_EXP[i] = GF_EXP[i - 255];
}
const gfMul = (a, b) => (a && b ? GF_EXP[GF_LOG[a] + GF_LOG[b]] : 0);

function rsGenerator(degree) {
  let g = [1];
  for (let i = 0; i < degree; i += 1) {
    const next = new Array(g.length + 1).fill(0);
    for (let j = 0; j < g.length; j += 1) {
      next[j] ^= g[j];
      next[j + 1] ^= gfMul(g[j], GF_EXP[i]);
    }
    g = next;
  }
  return g;
}

function rsEncode(data, ecLen) {
  const gen = rsGenerator(ecLen);
  const res = new Array(ecLen).fill(0);
  for (const d of data) {
    const factor = d ^ res[0];
    res.shift();
    res.push(0);
    for (let i = 0; i < ecLen; i += 1) res[i] ^= gfMul(gen[i + 1], factor);
  }
  return res;
}

function encodeData(text, version) {
  const spec = VERSIONS[version];
  const bytes = new TextEncoder().encode(text);
  const bits = [];
  const push = (val, len) => {
    for (let i = len - 1; i >= 0; i -= 1) bits.push((val >> i) & 1);
  };
  push(0b0100, 4);
  push(bytes.length, 8);
  bytes.forEach((b) => push(b, 8));
  const cap = spec.data * 8;
  for (let i = 0; i < 4 && bits.length < cap; i += 1) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);
  const codewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0;
    for (let j = 0; j < 8; j += 1) v = (v << 1) | bits[i + j];
    codewords.push(v);
  }
  let pad = 0xec;
  while (codewords.length < spec.data) {
    codewords.push(pad);
    pad = pad === 0xec ? 0x11 : 0xec;
  }
  return codewords;
}

function interleave(codewords, version) {
  const spec = VERSIONS[version];
  const blocks = [];
  let offset = 0;
  for (const [count, len] of spec.blocks) {
    for (let i = 0; i < count; i += 1) {
      const data = codewords.slice(offset, offset + len);
      offset += len;
      blocks.push({ data, ec: rsEncode(data, spec.ec) });
    }
  }
  const out = [];
  const maxData = Math.max(...blocks.map((b) => b.data.length));
  for (let i = 0; i < maxData; i += 1) {
    blocks.forEach((b) => {
      if (i < b.data.length) out.push(b.data[i]);
    });
  }
  for (let i = 0; i < spec.ec; i += 1) blocks.forEach((b) => out.push(b.ec[i]));
  return out;
}

function formatBits(mask) {
  const data = mask; // EC level M = 00, followed by 3 mask bits
  let d = data << 10;
  for (let i = 4; i >= 0; i -= 1) {
    if (d & (1 << (i + 10))) d ^= 0x537 << i;
  }
  return ((data << 10) | d) ^ 0x5412;
}

function buildMatrix(version, codewords) {
  const size = VERSIONS[version].size;
  const m = Array.from({ length: size }, () => new Array(size).fill(0));
  const reserved = Array.from({ length: size }, () => new Array(size).fill(false));
  const set = (r, c, v) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    m[r][c] = v ? 1 : 0;
    reserved[r][c] = true;
  };

  const finder = (r0, c0) => {
    for (let r = -1; r <= 7; r += 1) {
      for (let c = -1; c <= 7; c += 1) {
        const rr = r0 + r;
        const cc = c0 + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        const inside = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const dark =
          inside && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        set(rr, cc, dark);
      }
    }
  };
  finder(0, 0);
  finder(0, size - 7);
  finder(size - 7, 0);

  for (let i = 8; i < size - 8; i += 1) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }

  const positions = ALIGN[version] || [];
  for (const r of positions) {
    for (const c of positions) {
      if ((r <= 8 && c <= 8) || (r <= 8 && c >= size - 9) || (r >= size - 9 && c <= 8)) continue;
      for (let dr = -2; dr <= 2; dr += 1) {
        for (let dc = -2; dc <= 2; dc += 1) {
          const ring = Math.max(Math.abs(dr), Math.abs(dc));
          set(r + dr, c + dc, ring !== 1);
        }
      }
    }
  }

  // Reserve the format information areas, then place the dark module.
  for (let i = 0; i < 9; i += 1) {
    if (!reserved[8][i]) set(8, i, false);
    if (!reserved[i][8]) set(i, 8, false);
  }
  for (let i = 0; i < 8; i += 1) {
    if (!reserved[8][size - 1 - i]) set(8, size - 1 - i, false);
    if (!reserved[size - 1 - i][8]) set(size - 1 - i, 8, false);
  }
  set(size - 8, 8, true);

  const totalBits = codewords.length * 8;
  const getBit = (i) => (codewords[i >> 3] >> (7 - (i & 7))) & 1;
  let bitIndex = 0;
  let upward = true;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col -= 1;
    for (let i = 0; i < size; i += 1) {
      const row = upward ? size - 1 - i : i;
      for (let c = 0; c < 2; c += 1) {
        const cc = col - c;
        if (reserved[row][cc]) continue;
        let bit = bitIndex < totalBits ? getBit(bitIndex) : 0;
        bitIndex += 1;
        if ((row + cc) % 2 === 0) bit ^= 1; // mask 0
        m[row][cc] = bit;
      }
    }
    upward = !upward;
  }

  const fmt = formatBits(0);
  const fb = (i) => (fmt >> i) & 1;
  for (let i = 0; i <= 5; i += 1) m[8][i] = fb(i);
  m[8][7] = fb(6);
  m[8][8] = fb(7);
  m[7][8] = fb(8);
  for (let i = 9; i <= 14; i += 1) m[14 - i][8] = fb(i);
  for (let i = 0; i <= 6; i += 1) m[size - 1 - i][8] = fb(i);
  for (let i = 7; i <= 14; i += 1) m[8][size - 15 + i] = fb(i);

  return m;
}

export function encodeQR(text) {
  const value = String(text ?? "");
  const bytes = new TextEncoder().encode(value);
  let version = 0;
  for (let v = 1; v <= 6; v += 1) {
    if (bytes.length <= VERSIONS[v].data - 2) {
      version = v;
      break;
    }
  }
  if (!version) throw new Error("QR: contenu trop long");
  const data = encodeData(value, version);
  const codewords = interleave(data, version);
  const modules = buildMatrix(version, codewords);
  return { version, size: VERSIONS[version].size, modules };
}