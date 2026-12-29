/**
 * 도시의 배치 데이터. +x 동쪽, +z 남쪽, 단위 m. 땅의 모양은 terrain.ts에 있다.
 * 화면 표시(CityView, LandView)와 충돌(Collision)이 모두 이 파일을 기준으로 한다.
 */
import { createRandom } from '../core/random';
import type { Collider } from '../player/Collision';
import {
  BOUNDS, BRIDGES, BRIDGE_WIDTH, distanceToPath, groundAt, heightAt, INWANG, NAMSAN, RIVER_BRIDGES,
  riverHalfWidth, riverZ, shoreDistance, SPANS, spanAt, STREAM, TRAILS, YEOUIDO, type Path,
} from './terrain';

import { BUKCHON, DDP, inMuseum, nearSite, PONDS, SITE_COLLIDERS } from './sites';

export { BOUNDS, BRIDGES, BRIDGE_WIDTH, STREAM, heightAt };

export type Road = { path: Path; width: number };
export type Building = { x: number; z: number; w: number; h: number; d: number; tint: number };
export type Tree = { x: number; z: number; scale: number; kind: 'round' | 'cone'; leaf: 'green' | 'ginkgo' | 'blossom' };
export type Rock = { x: number; z: number; r: number };

export const PALACE = { x: -130, z: -275, gateWidth: 36, gateDepth: 11, gateHeight: 9, wallHeight: 4.2 } as const;
/** 광화문의 세 문. x는 문 중심, r은 아치 반지름. */
export const GATE_ARCHES = [
  { x: -9.72, r: 2.52 },
  { x: 0, r: 3.06 },
  { x: 9.72, r: 2.52 },
] as const;

/** 앞으로 명소가 들어설 자리. 지금은 건물 없이 공원으로 비워 둔다. */
export const RESERVED = [
  { id: 'sungnyemun', x: -174, z: -90, r: 22 },
  { id: 'museum', x: -62, z: 104, r: 44 },
  { id: 'ddp', x: 268, z: -187, r: 38 },
  { id: 'forest', x: 285, z: 55, r: 60 },
  { id: 'bongeunsa', x: 250, z: 325, r: 44 },
  { id: 'jamsil', x: 460, z: 305, r: 58 },
] as const;

const line = (width: number, ...path: [number, number][]): Road => ({ path, width });
/** 강가를 따라가는 길. side -1은 북쪽, 1은 남쪽. */
const riverside = (side: -1 | 1): [number, number][] =>
  Array.from({ length: 31 }, (_, i) => {
    const x = -600 + i * 40;
    return [x, riverZ(x) + side * (riverHalfWidth(x) + 24)];
  });

export const ROADS: readonly Road[] = [
  line(12, [-600, -215], [600, -215]), // 종로
  line(9, [-600, -160], [600, -160]),
  line(16, [PALACE.x, -262], [PALACE.x, -160]), // 세종대로
  line(14, [PALACE.x, -164], [-146, -118], [-142, -62], [-120, 60]),
  line(11, [-600, 60], [200, 60]),
  line(10, [200, -160], [200, 150]),
  line(12, [-380, -160], [-380, 460]),
  line(13, [60, 60], [60, 460]),
  line(12, [370, -345], [370, 460]),
  line(9, [-250, -160], [-250, 125]),
  line(9, [-160, 285], [-160, 460]),
  line(10, [180, 285], [180, 460]),
  line(9, [470, -345], [470, 105]),
  { path: riverside(-1), width: 10 }, // 강변북로
  { path: riverside(1), width: 10 }, // 올림픽대로
  line(14, [-600, 380], [600, 380]),
  ...BRIDGES.map((x) => line(7, [x, -209], [x, -160])),
  line(8, [20, -345], [20, -215]),
  line(8, [110, -345], [110, -215]),
  line(8, [250, -345], [250, -215]),
];

const LATTICE = 19;

function canBuild(x: number, z: number, margin: number): boolean {
  if (Math.abs(x - PALACE.x) < 60 + margin && z < -246 + margin && z > -366 - margin) return false;
  if (x > STREAM.x0 - 14 && x < STREAM.x1 + 8 + margin && Math.abs(z - STREAM.z) < 14 + margin) return false;
  if (shoreDistance(x, z) < 34 + margin) return false; // 강변 공원과 도로
  if (groundAt(x, z) !== 0 || Math.hypot(x - NAMSAN.x, z - NAMSAN.z) < 101 + margin) return false;
  if (Math.hypot(x - INWANG.x, z - INWANG.z) < 154 + margin) return false;
  if (RESERVED.some((r) => Math.hypot(x - r.x, z - r.z) < r.r + margin)) return false;
  if (nearSite(x, z, margin + 1)) return false;
  if (x > BUKCHON.minX - margin && x < BUKCHON.maxX + margin && z > BUKCHON.minZ - margin && z < BUKCHON.maxZ + margin) return false;
  return ROADS.every((r) => distanceToPath(x, z, r.path) >= r.width / 2 + 3 + margin);
}

function createBuildings(): Building[] {
  const list: Building[] = [];
  const fill = (seed: number, include: (gx: number, gz: number) => boolean) => {
    const random = createRandom(seed);
    for (let gx = -322 - LATTICE * 16; gx <= 626; gx += LATTICE) {
      for (let gz = -430; gz <= 480; gz += LATTICE) {
        if (!include(gx, gz)) continue;
        const x = gx + (random() - 0.5) * 3;
        const z = gz + (random() - 0.5) * 3;
        const w = 10 + random() * 4.5;
        const d = 10 + random() * 4.5;
        // 강남은 건물이 높다.
        const tall = z > 270 && x > 80 ? 1.6 : 1;
        const h = 8 + random() ** 2 * 30 * tall;
        const tint = random();
        if (random() < 0.08 || !canBuild(x, z, Math.max(w, d) / 2)) continue;
        list.push({ x, z, w, h, d, tint });
      }
    }
  };
  const downtown = (gx: number, gz: number) => Math.abs(gx) <= 322 && gz <= -70;
  fill(11, downtown);
  fill(12, (gx, gz) => !downtown(gx, gz));
  return list;
}

export const BUILDINGS: readonly Building[] = createBuildings();

const onTrail = (x: number, z: number, gap: number) => TRAILS.some((t) => distanceToPath(x, z, t) < gap);
const onRoad = (x: number, z: number, gap: number) => ROADS.some((r) => distanceToPath(x, z, r.path) < r.width / 2 + gap);

function createRocks(): Rock[] {
  const random = createRandom(29);
  const list: Rock[] = [];
  // 바위산인 인왕산의 꼭대기 둘레
  for (let i = 0; i < 80 && list.length < 26; i++) {
    const a = random() * Math.PI * 2;
    const distance = 18 + random() * 48;
    const r = 2 + random() * 4;
    const x = INWANG.x + Math.cos(a) * distance;
    const z = INWANG.z + Math.sin(a) * distance;
    if (onTrail(x, z, r + 3) || nearSite(x, z, r + 1) || list.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + r + 2)) continue;
    list.push({ x, z, r });
  }
  return list;
}

export const ROCKS: readonly Rock[] = createRocks();

function createTrees(): Tree[] {
  const random = createRandom(23);
  const list: Tree[] = [];
  const add = (x: number, z: number, scale: number, leaf: Tree['leaf'] = 'green') =>
    list.push({ x, z, scale, kind: leaf !== 'green' || random() > 0.45 ? 'round' : 'cone', leaf });
  // 세종대로 은행나무
  for (let z = -256; z <= -226; z += 10) for (const s of [-1, 1]) add(PALACE.x + s * 12.5, z, 1.15, 'ginkgo');
  // 청계천 가로수
  for (let x = -100; x <= 205; x += 14) {
    if (BRIDGES.some((b) => Math.abs(x - b) < 7)) continue;
    add(x, -197.5, 0.85);
    add(x + 5, -172.5, 0.85);
  }
  // 궁궐 안
  for (let i = 0; i < 10; i++) add(PALACE.x + (i % 2 ? 1 : -1) * (47 + random() * 6), -284 - i * 5.5, 1.3);

  const inTheWay = (x: number, z: number) =>
    onTrail(x, z, 4) || onRoad(x, z, 2) || nearSite(x, z, 2.5) || spanAt(x, z) !== null || ROCKS.some((r) => Math.hypot(r.x - x, r.z - z) < r.r + 1.5);
  const scatter = (count: number, size: number, place: () => [number, number], ok: (x: number, z: number) => boolean) => {
    for (let i = 0, made = 0; i < count * 6 && made < count; i++) {
      const [x, z] = place();
      if (inTheWay(x, z) || !ok(x, z)) continue;
      add(x, z, size + random() * 0.9);
      made++;
    }
  };
  const around = (cx: number, cz: number, inner: number, outer: number) => (): [number, number] => {
    const a = random() * Math.PI * 2;
    const r = Math.sqrt(inner ** 2 + random() * (outer ** 2 - inner ** 2));
    return [cx + Math.cos(a) * r, cz + Math.sin(a) * r];
  };
  scatter(280, 1.4, around(NAMSAN.x, NAMSAN.z, 24, 97), (x, z) => groundAt(x, z) > 0.5);
  scatter(300, 1.4, around(INWANG.x, INWANG.z, 40, 150), (x, z) => groundAt(x, z) > 0.5 && z > BOUNDS.minZ - 40);
  // 강변 공원: 물가와 강변도로 사이
  scatter(210, 0.9, () => [(random() - 0.5) * 1120, 90 + random() * 210], (x, z) => {
    const d = Math.abs(z - riverZ(x)) - riverHalfWidth(x);
    return d > 4 && d < 17 && groundAt(x, z) === 0;
  });
  scatter(34, 1, around(YEOUIDO.x, YEOUIDO.z, 0, 70), (x, z) => groundAt(x, z) === 0 && Math.abs(z - YEOUIDO.z) < YEOUIDO.rz);
  // 명소가 들어설 자리의 둘레와 서울숲
  for (const r of RESERVED) {
    if (r.id === 'forest') scatter(90, 1.2, around(r.x, r.z, 0, r.r - 3), () => true);
    else scatter(Math.round(r.r / 3), 1.1, around(r.x, r.z, r.r * 0.8, r.r - 2), (x, z) => x > STREAM.x1 + 6 || z > -170);
  }
  // 석촌호수의 벚나무
  const lake = PONDS[1];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const [x, z] = [lake.x + Math.cos(a) * (lake.rx + 7), lake.z + Math.sin(a) * (lake.rz + 7)];
    if (!onRoad(x, z, 1) && !nearSite(x, z, 1)) add(x, z, 1.25, 'blossom');
  }
  // 큰길 가로수
  for (const road of [ROADS[4]!, ROADS[6]!, ROADS[7]!, ROADS[8]!, ROADS[15]!]) {
    const [from, to] = [road.path[0]!, road.path[road.path.length - 1]!];
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const ux = (to[0] - from[0]) / length;
    const uz = (to[1] - from[1]) / length;
    for (let t = 10; t < length; t += 24) {
      for (const s of [-1, 1]) {
        const x = from[0] + ux * t - uz * s * (road.width / 2 + 1.6);
        const z = from[1] + uz * t + ux * s * (road.width / 2 + 1.6);
        if (onRoad(x, z, 1) || nearSite(x, z, 2) || shoreDistance(x, z) < 20 || groundAt(x, z) !== 0 || z < -150) continue;
        add(x, z, 0.95);
      }
    }
  }
  return list;
}

export const TREES: readonly Tree[] = createTrees();

function createColliders(): Collider[] {
  const list: Collider[] = [...SITE_COLLIDERS];
  const box = (x: number, z: number, w: number, d: number, h: number) =>
    list.push({ kind: 'box', x, z, hw: w / 2, hd: d / 2, h });
  const circle = (x: number, z: number, r: number, h: number) => list.push({ kind: 'circle', x, z, r, h });

  for (const b of BUILDINGS) box(b.x, b.z, b.w, b.d, b.h);
  for (const t of TREES) circle(t.x, t.z, 0.28 * t.scale, groundAt(t.x, t.z) + 1.4 * t.scale);
  for (const r of ROCKS) circle(r.x, r.z, r.r * 0.92, groundAt(r.x, r.z) + r.r * 0.7);
  // 한강 다리 난간
  for (const span of SPANS)
    for (const side of [-1, 1])
      box(span.x + side * (span.width / 2 - 0.2), (span.z0 + span.z1) / 2, 0.4, span.z1 - span.z0, 0.9);

  // 광화문: 아치 사이의 벽만 막는다.
  const half = PALACE.gateWidth / 2;
  let edge = -half;
  for (const arch of [...GATE_ARCHES, { x: half, r: 0 }]) {
    const end = arch.x - arch.r;
    box(PALACE.x + (edge + end) / 2, PALACE.z, end - edge, PALACE.gateDepth, 16);
    edge = arch.x + arch.r;
  }
  for (const s of [-1, 1]) {
    box(PALACE.x + s * 37, PALACE.z, 38, 1.6, PALACE.wallHeight);
    box(PALACE.x + s * 56, PALACE.z - 43, 1.6, 86, PALACE.wallHeight);
    box(PALACE.x + s * 36, PALACE.z - 46, 9, 36, 7);
    circle(PALACE.x + s * 13, PALACE.z + 12, 2.1, 4.5);
  }
  box(PALACE.x, PALACE.z - 48, 46, 30, 16); // 근정전 월대

  // 청계천 난간: 다리 자리만 비운다.
  let start: number = STREAM.x0;
  for (const b of [...BRIDGES, STREAM.x1 + 20 + BRIDGE_WIDTH / 2]) {
    const end = b - BRIDGE_WIDTH / 2;
    for (const s of [-1, 1]) box((start + end) / 2, STREAM.z + s * STREAM.halfWidth, end - start, 0.5, 0.9);
    start = b + BRIDGE_WIDTH / 2;
  }
  for (const b of BRIDGES)
    for (const s of [-1, 1]) box(b + (s * BRIDGE_WIDTH) / 2, STREAM.z, 0.4, STREAM.halfWidth * 2, 0.9);
  box(STREAM.x0, STREAM.z, 0.5, STREAM.halfWidth * 2, 0.9);
  return list;
}

export const COLLIDERS: readonly Collider[] = createColliders();

/** 힌트와 정보 카드, 화면 왼쪽 위에 쓰는 동네 이름. */
export function areaName(x: number, z: number): string {
  const { x: px, z: pz } = PALACE;
  if (inMuseum(x, z)) return '서울국보박물관';
  if (x > BUKCHON.minX && x < BUKCHON.maxX && z > BUKCHON.minZ && z < BUKCHON.maxZ) return '북촌';
  if (Math.hypot(x - NAMSAN.x, z - NAMSAN.z) < 92) return '남산';
  if (Math.hypot(x - INWANG.x, z - INWANG.z) < 150) return '인왕산';
  if (z > -150) return southName(x, z);
  if (x < -212) return '서대문 근처';
  if (x > DDP[0].x - 18 && x < DDP[1].x + 18 && Math.abs(z - DDP[0].z) < 22) return '동대문디자인플라자';
  if (x > 222) return '동대문 근처';
  if (Math.abs(x - px) < 55 && z < pz - PALACE.gateDepth / 2) return '경복궁 안';
  if (Math.abs(x - px) < 25 && z < -222) return '광화문 앞';
  if (Math.abs(z - -215) <= 9) return x < px ? '광화문 네거리 서쪽 큰길' : x < 50 ? '종로 서쪽 큰길' : '종로 동쪽 큰길';
  if (z < -224) {
    if (x < px) return '경복궁 서쪽 동네';
    return x < 0 ? '경복궁 동쪽 담장 근처' : x < 110 ? '종로 북쪽 동네' : '종로 북동쪽 동네';
  }
  if (z > -167) return x < -80 ? '세종대로 남쪽 끝' : x < 50 ? '남산 아랫길 서쪽' : '남산 아랫길 동쪽';
  if (x < STREAM.x0) return '세종대로 서쪽 골목';
  const side = z < STREAM.z ? '북쪽' : '남쪽';
  return `청계천 ${x < 50 ? '서쪽' : '동쪽'} 구간, 물길 ${side}`;
}

const PARKS: Record<string, string> = { forest: '서울숲', bongeunsa: '봉은사', jamsil: '석촌호수' };

function southName(x: number, z: number): string {
  if (Math.hypot((x - YEOUIDO.x) / YEOUIDO.rx, (z - YEOUIDO.z) / YEOUIDO.rz) < 1) return '여의도';
  for (const r of RESERVED) if (r.id in PARKS && Math.hypot(x - r.x, z - r.z) < r.r) return PARKS[r.id]!;
  const span = spanAt(x, z);
  if (span) return RIVER_BRIDGES.find((b) => b.x === span.x)!.name;
  const north = z < riverZ(x);
  if (shoreDistance(x, z) < 30) return north ? '한강 북쪽 강변' : '한강 남쪽 강변';
  if (north) return x < -200 ? '마포' : x < 130 ? (z < 0 ? '서울역 근처' : '용산') : x < 350 ? '성동' : '광진';
  return x < -150 ? '영등포' : x < 130 ? '반포' : x < 345 ? '강남' : '잠실';
}
