/** 명소, 박물관, 지하철 출입구의 배치와 충돌. 모양은 LandmarkView.ts와 ModernView.ts가 그린다. */
import { STATION_SIZE, STATIONS } from '../data/stations';
import { createRandom } from '../core/random';
import type { Collider } from '../player/Collision';
import { groundAt, INWANG, NAMSAN } from './terrain';

export const SUNGNYEMUN = { x: -174, z: -90, w: 27, d: 12, h: 7, arch: 2.8 } as const;

/** 북쪽(큰길)을 보고 있는 박물관. 안으로 걸어 들어갈 수 있다. */
export const MUSEUM = { x: -62, z: 104, w: 58, d: 38, h: 9.5, wall: 1, door: 10 } as const;
export const MUSEUM_COLUMNS = [-28, -21, -14, -7, 7, 14, 21, 28].map((x) => ({ x: MUSEUM.x + x, z: MUSEUM.z - 22 }));
export const MUSEUM_DESK = { x: MUSEUM.x + 15, z: MUSEUM.z - 13.5, w: 6, d: 1.4 } as const;
/** 진열장 12개. 순서가 신호 번호와 같다. */
export const CASES = Array.from({ length: 12 }, (_, i) => ({
  x: MUSEUM.x - 20 + (i % 6) * 8,
  z: MUSEUM.z + (i < 6 ? -4 : 9),
}));
export const CASE_SIZE = 1.9;
/** 진열장 앞에서 국보를 넣을 수 있는 거리. 진열장 가운데에서 잰다. */
export const CASE_RANGE = 2.8;

export const BONGEUNSA = { x: 250, z: 325 } as const;
export const GYEONGHOERU = { x: -160, z: -350, w: 24, d: 15 } as const;

export const BUKCHON = { minX: -62, maxX: 10, minZ: -344, maxZ: -238 } as const;
export type House = { x: number; z: number; w: number; d: number; h: number; turned: boolean };

function createHouses(): House[] {
  const random = createRandom(67);
  const list: House[] = [];
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 8; j++) {
      const x = -54 + i * 14 + (random() - 0.5);
      const z = -336 + j * 13 + (random() - 0.5);
      const long = 8.6 + random() * 1.2;
      const short = 6 + random() * 0.8;
      const turned = random() < 0.35;
      const h = 2.7 + random() * 0.4;
      if (random() < 0.1) continue; // 마당
      list.push({ x, z, w: turned ? short : long, d: turned ? long : short, h, turned });
    }
  }
  return list;
}

export const HOUSES: readonly House[] = createHouses();

/** 인왕산 능선을 따라가는 성벽. 산책로가 지나지 않는 방향으로만 뻗어 길을 막지 않는다. */
const ridge = (from: number, to: number, angle: (r: number) => number) =>
  Array.from({ length: Math.floor(to - from) + 1 }, (_, i) => {
    const r = from + i;
    return [INWANG.x + Math.cos(angle(r)) * r, INWANG.z + Math.sin(angle(r)) * r] as const;
  });
export const FORTRESS = [
  ridge(14, 146, (r) => 1.88 + 0.12 * Math.sin(r / 18)),
  ridge(14, 62, (r) => -Math.PI / 2 + 0.1 * Math.sin(r / 15)),
] as const;
export const FORTRESS_HEIGHT = 2.4;

export const SEOUL_TOWER = { x: NAMSAN.x, z: NAMSAN.z, r: 5.6 } as const;
/** 두 덩어리 사이로 지나갈 수 있다. */
export const DDP = [
  { x: 249, z: -187, rx: 15, rz: 13, h: 9 },
  { x: 287, z: -187, rx: 15, rz: 13.5, h: 11 },
] as const;
export const YEOUIDO_TOWERS = [
  { x: -336, z: 214, w: 11, h: 62, color: '#b98a45', glass: '#d9b06a' },
  { x: -322, z: 206, w: 9, h: 44, color: '#7e97a8', glass: '#a9c3d1' },
  { x: -345, z: 199, w: 9, h: 36, color: '#8b98a3', glass: '#b9c9d3' },
] as const;
export const ASSEMBLY = { x: -424, z: 211, w: 26, d: 17 } as const;
/** 서울숲 연못과 석촌호수. */
export const PONDS = [
  { x: 292, z: 60, rx: 16, rz: 11 },
  { x: 474, z: 318, rx: 36, rz: 24 },
] as const;
export const JAMSIL_TOWER = { x: 426, z: 284, r: 9.6 } as const;

function createSiteColliders(): Collider[] {
  const list: Collider[] = [];
  const box = (x: number, z: number, w: number, d: number, h: number) =>
    list.push({ kind: 'box', x, z, hw: w / 2, hd: d / 2, h });
  const circle = (x: number, z: number, r: number, h: number) => list.push({ kind: 'circle', x, z, r, h });

  // 숭례문: 홍예문 양옆의 석축과 짧은 성벽
  for (const s of [-1, 1]) {
    const { x, z, w, d, arch } = SUNGNYEMUN;
    box(x + (s * (w / 2 + arch)) / 2, z, w / 2 - arch, d, 15);
    box(x + s * (w / 2 + 3), z, 6, 3, 4);
  }

  const m = MUSEUM;
  const side = (m.w - m.door) / 2;
  for (const s of [-1, 1]) {
    box(m.x + s * (m.door / 2 + side / 2), m.z - m.d / 2, side, m.wall, m.h);
    box(m.x + (s * m.w) / 2, m.z, m.wall, m.d, m.h);
  }
  box(m.x, m.z + m.d / 2, m.w, m.wall, m.h);
  for (const c of MUSEUM_COLUMNS) circle(c.x, c.z, 0.7, m.h);
  for (const c of CASES) box(c.x, c.z, CASE_SIZE, CASE_SIZE, 2.6);
  box(MUSEUM_DESK.x, MUSEUM_DESK.z, MUSEUM_DESK.w, MUSEUM_DESK.d, 1.1);
  circle(MUSEUM_DESK.x, MUSEUM_DESK.z - 1.6, 0.4, 1.8);

  const t = BONGEUNSA;
  for (const s of [-1, 1]) circle(t.x + s * 3.6, t.z + 32, 0.4, 5); // 일주문
  box(t.x, t.z - 12, 26, 15.5, 11); // 대웅전
  for (const s of [-1, 1]) box(t.x + s * 27, t.z + 6, 8, 19, 6);
  box(t.x, t.z + 9, 3.4, 3.4, 7); // 석탑
  for (const s of [-1, 1]) circle(t.x + s * 7, t.z + 4, 0.6, 2.6);
  box(t.x + 23, t.z - 26, 8, 7, 12); // 미륵대불

  box(GYEONGHOERU.x, GYEONGHOERU.z, GYEONGHOERU.w, GYEONGHOERU.d, 0.8);
  for (const h of HOUSES) box(h.x, h.z, h.w, h.d, h.h + 1.4);
  for (const line of FORTRESS) for (const [x, z] of line) circle(x, z, 0.75, groundAt(x, z) + FORTRESS_HEIGHT);

  circle(SEOUL_TOWER.x, SEOUL_TOWER.z, SEOUL_TOWER.r, 90);
  for (const s of [-1, 1]) circle(SEOUL_TOWER.x + s * 9, SEOUL_TOWER.z - 7, 0.8, groundAt(SEOUL_TOWER.x, SEOUL_TOWER.z) + 2.6);
  for (const m of DDP) {
    circle(m.x, m.z, m.rz, m.h);
    for (const s of [-1, 1]) circle(m.x + s * 5, m.z, m.rz - 3, m.h);
  }
  for (const t of YEOUIDO_TOWERS) box(t.x, t.z, t.w, t.w, t.h);
  box(ASSEMBLY.x, ASSEMBLY.z, ASSEMBLY.w, ASSEMBLY.d, 11);
  circle(JAMSIL_TOWER.x, JAMSIL_TOWER.z, JAMSIL_TOWER.r, 122);
  for (const p of PONDS) {
    const n = Math.ceil((p.rx + p.rz) * 2.9);
    for (let i = 0; i < n; i++) circle(p.x + Math.cos((i / n) * 2 * Math.PI) * p.rx, p.z + Math.sin((i / n) * 2 * Math.PI) * p.rz, 0.8, 0.5);
  }
  for (const s of STATIONS) box(s.x, s.z, STATION_SIZE.w, STATION_SIZE.d, STATION_SIZE.h);
  return list;
}

export const SITE_COLLIDERS: readonly Collider[] = createSiteColliders();

/** 명소 시설에서 gap보다 가까운지. 나무와 바위를 놓을 때 피하는 데 쓴다. */
export function nearSite(x: number, z: number, gap: number): boolean {
  if (Math.abs(x - MUSEUM.x) < 9 && z < MUSEUM.z && z > MUSEUM.z - 48) return true; // 박물관 앞마당
  if (PONDS.some((p) => Math.hypot((x - p.x) / (p.rx + gap), (z - p.z) / (p.rz + gap)) < 1)) return true;
  if (STATIONS.some((s) => Math.abs(x - s.x) < 3 + gap && z > s.z - 4 - gap && z < s.z + 8 + gap)) return true; // 역 출구 앞
  if (Math.abs(x - SUNGNYEMUN.x) < 14 && Math.abs(z - SUNGNYEMUN.z) < 34) return true; // 숭례문 앞뒤 광장
  if (Math.abs(x - BONGEUNSA.x) < 7 && z > BONGEUNSA.z - 4 && z < BONGEUNSA.z + 48) return true; // 절 가운데 길
  return SITE_COLLIDERS.some((c) =>
    c.kind === 'circle'
      ? Math.hypot(x - c.x, z - c.z) < c.r + gap
      : Math.hypot(Math.max(0, Math.abs(x - c.x) - c.hw), Math.max(0, Math.abs(z - c.z) - c.hd)) < gap,
  );
}

export const inMuseum = (x: number, z: number) =>
  Math.abs(x - MUSEUM.x) < MUSEUM.w / 2 && Math.abs(z - MUSEUM.z) < MUSEUM.d / 2;
