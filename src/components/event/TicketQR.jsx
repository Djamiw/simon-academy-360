const SIZE = 21;

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function cellOn(x, y, code) {
  const h = hash(`${code}:${x}:${y}`);
  const finder =
    (x < 7 && y < 7) || (x > SIZE - 8 && y < 7) || (x < 7 && y > SIZE - 8);
  if (finder) {
    const lx = x > SIZE - 8 ? SIZE - 1 - x : x;
    const ly = y > SIZE - 8 ? SIZE - 1 - y : y;
    const ring = Math.min(lx, ly, 6 - Math.max(lx, ly));
    return ring !== 1 && ring !== 3 ? 1 : 0;
  }
  return (h >> 3) % 100 < 46 ? 1 : 0;
}

export default function TicketQR({ code = "TKT-DEMO", size = 148 }) {
  const cells = [];
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      if (cellOn(x, y, code)) cells.push(`${x}-${y}`);
    }
  }
  const on = new Set(cells);

  return (
    <div className="inline-flex flex-col items-center gap-2">
      <div
        className="grid rounded-lg bg-ivory p-2"
        style={{ gridTemplateColumns: `repeat(${SIZE}, 1fr)`, width: size, height: size }}
        role="img"
        aria-label={`Code billet ${code}`}
      >
        {Array.from({ length: SIZE * SIZE }).map((_, i) => {
          const x = i % SIZE;
          const y = Math.floor(i / SIZE);
          return <span key={i} style={{ background: on.has(`${x}-${y}`) ? "#091612" : "transparent" }} />;
        })}
      </div>
      <p className="font-mono text-[10px] tracking-[0.14em] text-mist/60">{code}</p>
    </div>
  );
}