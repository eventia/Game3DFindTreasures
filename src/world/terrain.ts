/**
 * 압축 서울의 땅. +x 동쪽, +z 남쪽, 단위 m.
 * 화면에 그리는 땅과 발이 닿는 높이가 정확히 같도록, 둘 다 여기의 격자(GRID)를 쓴다.
 */

/** 플레이어가 돌아다닐 수 있는 범위. */
export const BOUNDS = { minX: -540, maxX: 540, minZ: -415, maxZ: 420 } as const;

export const STREAM = { x0: -110, x1: 212, z: -185, halfWidth: 5, depth: 2.5, water: -1.7 } as const;
/** 청계천 다리의 x 위치. */
export const BRIDGES = [-60, 20, 110, 180] as const;
export const BRIDGE_WIDTH = 8;

export const NAMSAN = { x: 30, z: -55, height: 42, radius: 52.5, top: 36 } as const;
export const INWANG = { x: -375, z: -375, height: 62, radius: 78, top: 58 } as const;

export const RIVER_WATER = -1.4;
/** 이보다 낮은 땅은 물이 깊어 들어갈 수 없다. */
export const WADE_LIMIT = -1;
const RIVER_DEPTH = 5;
export const YEOUIDO = { x: -380, z: 212, rx: 78, rz: 30 } as const;

/** 한강 가운데의 z. 동쪽과 서쪽 끝에서 북쪽으로 휜다. */
export function riverZ(x: number): number {
  const c = Math.max(-600, Math.min(600, x));
  return 212 - 60 * (Math.max(0, c - 150) / 450) ** 2 - 75 * (Math.max(0, -430 - c) / 170) ** 2;
}

/** 한강 폭의 절반. 여의도 둘레에서 넓어진다. */
export function riverHalfWidth(x: number): number {
  return 42 + 26 * Math.exp(-(((x - YEOUIDO.x) / 90) ** 2));
}

/** 물가까지의 거리. 육지에서 양수, 물에서 음수다. */
export function shoreDistance(x: number, z: number): number {
  const bank = Math.abs(z - riverZ(x)) - riverHalfWidth(x);
  const island = (1 - Math.hypot((x - YEOUIDO.x) / YEOUIDO.rx, (z - YEOUIDO.z) / YEOUIDO.rz)) * YEOUIDO.rz;
  return Math.max(bank, island);
}

type Hill = { x: number; z: number; height: number; radius: number; top: number };
/** 어디로든 걸어 오를 수 있게 가장 가파른 곳도 35도를 넘지 않는 산. 꼭대기는 평평하다. */
const hill = (h: Hill, x: number, z: number) =>
  Math.min(h.top, Math.max(0, h.height * Math.exp(-((x - h.x) ** 2 + (z - h.z) ** 2) / h.radius ** 2) - 1.2));

/** 격자점의 원래 높이. */
function rawHeight(x: number, z: number): number {
  if (x > STREAM.x0 && x < STREAM.x1 && Math.abs(z - STREAM.z) < STREAM.halfWidth) {
    return BRIDGES.some((b) => Math.abs(x - b) <= BRIDGE_WIDTH / 2) ? 0 : -STREAM.depth;
  }
  const shore = shoreDistance(x, z);
  if (shore < 0) return Math.max(-RIVER_DEPTH, shore * 0.35);
  return hill(NAMSAN, x, z) + hill(INWANG, x, z);
}

function lines(from: number, to: number, step: number, outerFrom: number, outerTo: number, extra: readonly number[]): number[] {
  const list = [...extra];
  const add = (v: number) => {
    if (extra.every((e) => Math.abs(e - v) > 1)) list.push(v);
  };
  for (let v = from; v <= to; v += step) add(v);
  for (let v = from - 40; v >= outerFrom; v -= 40) add(v);
  for (let v = to + 40; v <= outerTo; v += 40) add(v);
  return list.sort((a, b) => a - b);
}

// 청계천 벽이 수직이 되도록 물길 가장자리에 격자선을 바짝 붙인다.
const E = 0.01;
const pair = (v: number) => [v - E, v + E];
const xs = lines(-560, 560, 10, -920, 920, [
  ...pair(STREAM.x0),
  ...pair(STREAM.x1),
  ...BRIDGES.flatMap((b) => [...pair(b - BRIDGE_WIDTH / 2), ...pair(b + BRIDGE_WIDTH / 2)]),
]);
const zs = lines(-480, 440, 10, -800, 800, [...pair(STREAM.z - STREAM.halfWidth), ...pair(STREAM.z + STREAM.halfWidth)]);
const heights = new Float32Array(xs.length * zs.length);
xs.forEach((x, i) => zs.forEach((z, j) => (heights[i * zs.length + j] = rawHeight(x, z))));

export const GRID = { xs: xs as readonly number[], zs: zs as readonly number[], at: (i: number, j: number) => heights[i * zs.length + j]! };

function cellIndex(list: readonly number[], v: number): number {
  let low = 0;
  let high = list.length - 2;
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if (list[middle]! <= v) low = middle;
    else high = middle - 1;
  }
  return low;
}

/** 다리를 뺀 땅의 높이. 그려진 삼각형 면 위의 값과 같다. */
export function groundAt(x: number, z: number): number {
  const i = cellIndex(xs, x);
  const j = cellIndex(zs, z);
  const u = Math.max(0, Math.min(1, (x - xs[i]!) / (xs[i + 1]! - xs[i]!)));
  const v = Math.max(0, Math.min(1, (z - zs[j]!) / (zs[j + 1]! - zs[j]!)));
  const h00 = GRID.at(i, j);
  const h01 = GRID.at(i, j + 1);
  const h11 = GRID.at(i + 1, j + 1);
  const h10 = GRID.at(i + 1, j);
  return v >= u ? h00 + v * (h01 - h00) + u * (h11 - h01) : h00 + u * (h10 - h00) + v * (h11 - h10);
}

/** 한강 다리의 한 구간. 여의도를 지나는 다리는 두 구간이다. */
export type Span = { x: number; z0: number; z1: number; width: number; rise: number };
export const RIVER_BRIDGES = [
  { x: -380, width: 14, name: '여의도 다리' },
  { x: 60, width: 15, name: '반포대교' },
  { x: 370, width: 14, name: '잠실 다리' },
] as const;
const ABUTMENT = 10;

function findSpans(): Span[] {
  const spans: Span[] = [];
  for (const { x, width } of RIVER_BRIDGES) {
    let start: number | null = null;
    for (let z = 60; z <= 340; z++) {
      const wet = shoreDistance(x, z) < 0;
      if (wet && start === null) start = z;
      if (wet || start === null) continue;
      const z0 = start - ABUTMENT;
      const z1 = z + ABUTMENT;
      spans.push({ x, z0, z1, width, rise: Math.min(5, (z1 - z0) * 0.045) });
      start = null;
    }
  }
  return spans;
}

export const SPANS: readonly Span[] = findSpans();

/** 가운데가 봉긋한 상판의 높이. */
export const deckHeight = (s: Span, z: number) => s.rise * Math.sin((Math.PI * (z - s.z0)) / (s.z1 - s.z0));

export function spanAt(x: number, z: number): Span | null {
  return SPANS.find((s) => Math.abs(x - s.x) <= s.width / 2 && z >= s.z0 && z <= s.z1) ?? null;
}

/** 발이 닿는 높이. 다리 위에서는 상판의 높이다. */
export function heightAt(x: number, z: number): number {
  const span = spanAt(x, z);
  return span ? deckHeight(span, z) : groundAt(x, z);
}

export type Path = readonly (readonly [number, number])[];

/** 점에서 꺾은선까지의 거리. */
export function distanceToPath(x: number, z: number, path: Path): number {
  let best = Infinity;
  for (let i = 1; i < path.length; i++) {
    const [ax, az] = path[i - 1]!;
    const [bx, bz] = path[i]!;
    const dx = bx - ax;
    const dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}

/** 산을 돌아 오르는 산책로. */
function spiral(h: Hill, outer: number, inner: number, from: number, turn: number): [number, number][] {
  return Array.from({ length: 61 }, (_, i) => {
    const t = i / 60;
    const a = from + turn * t;
    const r = outer + (inner - outer) * t;
    return [h.x + Math.cos(a) * r, h.z + Math.sin(a) * r];
  });
}

export const TRAILS: readonly Path[] = [
  spiral(NAMSAN, 100, 10, -Math.PI / 2, Math.PI * 2.4), // 북쪽 기슭에서 시작
  spiral(INWANG, 152, 8, Math.PI / 4, -Math.PI * 1.3), // 남동쪽 기슭에서 시작
];
