/**
 * 시험판 구역(광화문~청계천)의 배치 데이터. +x 동쪽, +z 남쪽, 단위 m.
 * 화면 표시(CityView)와 충돌(Collision)이 모두 이 파일을 기준으로 한다.
 */
import { createRandom } from '../core/random';
import type { Collider } from '../player/Collision';
import { RETURN_POINT } from '../data/landmarks';

export type Road = { x0: number; z0: number; x1: number; z1: number; width: number };
export type Building = { x: number; z: number; w: number; h: number; d: number; tint: number };
export type Tree = { x: number; z: number; scale: number; kind: 'round' | 'cone'; ginkgo: boolean };

/** 플레이어가 돌아다닐 수 있는 범위. */
export const BOUNDS = { minX: -212, maxX: 212, minZ: -345, maxZ: -151 } as const;

export const PALACE = { x: -130, z: -275, gateWidth: 36, gateDepth: 11, gateHeight: 9, wallHeight: 4.2 } as const;
/** 광화문의 세 문. x는 문 중심, r은 아치 반지름. */
export const GATE_ARCHES = [
  { x: -9.72, r: 2.52 },
  { x: 0, r: 3.06 },
  { x: 9.72, r: 2.52 },
] as const;

export const STREAM = { x0: -110, x1: 212, z: -185, halfWidth: 5, depth: 2.5, water: -1.7 } as const;
export const BRIDGES = [-60, 20, 110, 180] as const;
export const BRIDGE_WIDTH = 8;

export const ROADS: readonly Road[] = [
  { x0: -130, z0: -262, x1: -130, z1: -160, width: 16 },
  { x0: -330, z0: -215, x1: 330, z1: -215, width: 12 },
  { x0: -330, z0: -160, x1: 330, z1: -160, width: 9 },
  ...BRIDGES.map((x) => ({ x0: x, z0: -209, x1: x, z1: -160, width: 7 })),
  { x0: 20, z0: -345, x1: 20, z1: -215, width: 8 },
  { x0: 110, z0: -345, x1: 110, z1: -215, width: 8 },
];

const hill = (x: number, z: number, cx: number, cz: number, height: number, radius: number) =>
  height * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / radius ** 2);

/** 땅 높이. 청계천 물길은 땅이 꺼져 있고 다리 위는 길과 같은 높이다. */
export function heightAt(x: number, z: number): number {
  const inStream = x > STREAM.x0 && x < STREAM.x1 && Math.abs(z - STREAM.z) < STREAM.halfWidth;
  if (inStream) return BRIDGES.some((b) => Math.abs(x - b) <= BRIDGE_WIDTH / 2) ? 0 : -STREAM.depth;
  const h = hill(x, z, 30, -55, 58, 50) + hill(x, z, -345, -345, 78, 60) - 1.2;
  return Math.max(0, h);
}

function distanceToRoad(x: number, z: number, r: Road): number {
  const dx = Math.max(Math.min(r.x0, r.x1) - x, 0, x - Math.max(r.x0, r.x1));
  const dz = Math.max(Math.min(r.z0, r.z1) - z, 0, z - Math.max(r.z0, r.z1));
  return Math.hypot(dx, dz);
}

function createBuildings(): Building[] {
  const random = createRandom(11);
  const list: Building[] = [];
  for (let gx = -322; gx <= 322; gx += 19) {
    for (let gz = -430; gz <= -70; gz += 19) {
      const x = gx + (random() - 0.5) * 3;
      const z = gz + (random() - 0.5) * 3;
      const w = 10 + random() * 4.5;
      const d = 10 + random() * 4.5;
      const h = 8 + random() ** 2 * 30;
      const tint = random();
      if (random() < 0.08) continue;
      const margin = Math.max(w, d) / 2;
      const nearPalace = Math.abs(x - PALACE.x) < 60 + margin && z < -246 + margin && z > -366 - margin;
      const nearStream = x > STREAM.x0 - 14 && Math.abs(z - STREAM.z) < 14 + margin;
      const nearRoad = ROADS.some((r) => distanceToRoad(x, z, r) < r.width / 2 + 3 + margin);
      if (nearPalace || nearStream || nearRoad || heightAt(x, z) > 0) continue;
      list.push({ x, z, w, h, d, tint });
    }
  }
  return list;
}

export const BUILDINGS: readonly Building[] = createBuildings();

function createTrees(): Tree[] {
  const random = createRandom(23);
  const list: Tree[] = [];
  const add = (x: number, z: number, scale: number, ginkgo = false) =>
    list.push({ x, z, scale, kind: ginkgo || random() > 0.45 ? 'round' : 'cone', ginkgo });
  // 세종대로 은행나무
  for (let z = -256; z <= -226; z += 10) for (const s of [-1, 1]) add(PALACE.x + s * 12.5, z, 1.15, true);
  // 청계천 가로수
  for (let x = -100; x <= 205; x += 14) {
    if (BRIDGES.some((b) => Math.abs(x - b) < 7)) continue;
    add(x, -197.5, 0.85);
    add(x + 5, -172.5, 0.85);
  }
  // 궁궐 안
  for (let i = 0; i < 10; i++) add(PALACE.x + (i % 2 ? 1 : -1) * (47 + random() * 6), -284 - i * 5.5, 1.3);
  // 남산과 인왕산 자락
  for (let i = 0; i < 900 && list.length < 330; i++) {
    const south = random() > 0.35;
    const x = south ? 30 + (random() - 0.5) * 190 : -345 + random() * 150;
    const z = south ? -55 - random() * 95 : -400 + random() * 150;
    if (heightAt(x, z) > 1.5) add(x, z, 1.4 + random());
  }
  return list;
}

export const TREES: readonly Tree[] = createTrees();

function createColliders(): Collider[] {
  const list: Collider[] = [];
  const box = (x: number, z: number, w: number, d: number, h: number) =>
    list.push({ kind: 'box', x, z, hw: w / 2, hd: d / 2, h });
  const circle = (x: number, z: number, r: number, h: number) => list.push({ kind: 'circle', x, z, r, h });

  for (const b of BUILDINGS) box(b.x, b.z, b.w, b.d, b.h);
  for (const t of TREES) circle(t.x, t.z, 0.28 * t.scale, 1.4 * t.scale);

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

  // 반환소 탁자
  box(RETURN_POINT.x, RETURN_POINT.z, 3, 1.2, 1);
  return list;
}

export const COLLIDERS: readonly Collider[] = createColliders();

/** 힌트와 정보 카드에 쓰는 동네 이름. */
export function areaName(x: number, z: number): string {
  const { x: px, z: pz } = PALACE;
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
