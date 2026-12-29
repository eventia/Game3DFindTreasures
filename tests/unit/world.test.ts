import { describe, expect, it } from 'vitest';
import { chooseSpots, MIN_TREASURE_GAP } from '../../src/core/Placement';
import { LANDMARKS, START } from '../../src/data/landmarks';
import { exitOf, STATIONS } from '../../src/data/stations';
import { TREASURES } from '../../src/data/treasures';
import { CollisionWorld } from '../../src/player/Collision';
import { Player, PLAYER_RADIUS, RUN_SPEED } from '../../src/player/Player';
import { INWANG, NAMSAN, RIVER_BRIDGES, SPANS, TRAILS, WADE_LIMIT, deckHeight, distanceToPath, groundAt, riverZ, shoreDistance } from '../../src/world/terrain';
import { BUKCHON, CASES, CASE_RANGE, DDP, FORTRESS, HOUSES, MUSEUM, PONDS, SUNGNYEMUN, nearSite } from '../../src/world/sites';
import { createWalks } from '../../src/world/walks';
import { BOUNDS, BUILDINGS, COLLIDERS, GATE_ARCHES, PALACE, ROADS, TREES, areaName, heightAt } from '../../src/world/layout';

const world = new CollisionWorld(COLLIDERS, BOUNDS);

/** 출발점에서 1 m 격자로 걸어서 닿는 칸. */
function walkable(): (x: number, z: number, within: number) => boolean {
  const width = BOUNDS.maxX - BOUNDS.minX + 1;
  const depth = BOUNDS.maxZ - BOUNDS.minZ + 1;
  const seen = new Uint8Array(width * depth);
  const index = (x: number, z: number) => (x - BOUNDS.minX) * depth + (z - BOUNDS.minZ);
  const inside = (x: number, z: number) => x >= BOUNDS.minX && x <= BOUNDS.maxX && z >= BOUNDS.minZ && z <= BOUNDS.maxZ;
  const queue: number[] = [START.x, START.z];
  seen[index(START.x, START.z)] = 1;
  for (let i = 0; i < queue.length; i += 2) {
    const x = queue[i]!;
    const z = queue[i + 1]!;
    const here = heightAt(x, z);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx;
      const nz = z + dz;
      if (!inside(nx, nz) || seen[index(nx, nz)]) continue;
      const there = heightAt(nx, nz);
      if (there < WADE_LIMIT || Math.abs(there - here) > 0.7) continue;
      if (world.blocked(nx, nz, PLAYER_RADIUS) || world.blocked(x + dx / 2, z + dz / 2, PLAYER_RADIUS)) continue;
      seen[index(nx, nz)] = 1;
      queue.push(nx, nz);
    }
  }
  return (x, z, within) => {
    for (let dx = -3; dx <= 3; dx++)
      for (let dz = -3; dz <= 3; dz++) {
        const gx = Math.round(x) + dx;
        const gz = Math.round(z) + dz;
        if (Math.hypot(gx - x, gz - z) <= within && inside(gx, gz) && seen[index(gx, gz)]) return true;
      }
    return false;
  };
}

describe('맵', () => {
  const reachable = walkable();
  it('출발점이 막혀 있지 않다', () => {
    expect(world.blocked(START.x, START.z, PLAYER_RADIUS)).toBe(false);
  });
  it.each(TREASURES.flatMap((t) => t.spots.map((s, i) => ({ label: `${t.name} ${i + 1}`, ...s }))))(
    '걸어서 갈 수 있다: $label',
    ({ x, z }) => {
      expect(world.blocked(x, z, 0.5)).toBe(false);
      expect(reachable(x, z, 1.5)).toBe(true);
    },
  );
  it('명소 12곳의 안내 범위와 지하철역 출구에 갈 수 있다', () => {
    expect(LANDMARKS).toHaveLength(12);
    expect(STATIONS).toHaveLength(6);
    for (const s of STATIONS) expect(reachable(exitOf(s).x, exitOf(s).z, 0.8), s.name).toBe(true);
    for (const l of LANDMARKS) {
      expect(l.radius).toBeGreaterThan(10);
      const around = Array.from({ length: 16 }, (_, i) => [Math.cos(i / 2.5), Math.sin(i / 2.5)] as const);
      expect(around.some(([c, s]) => reachable(l.x + c * l.radius * 0.7, l.z + s * l.radius * 0.7, 2)), l.name).toBe(true);
    }
  });
  it('산꼭대기, 여의도, 강남까지 걸어서 갈 수 있다', () => {
    for (const [px, pz] of [[NAMSAN.x + 9, NAMSAN.z], [INWANG.x, INWANG.z], [-400, 212], [60, 330], [370, 330], [-380, 330], [530, 60], [-530, 380]] as const)
      expect(reachable(px, pz, 3), `${px}, ${pz}`).toBe(true);
  });
  it('어느 도로에서든 걸을 수 있다', () => {
    for (const { path } of ROADS)
      for (let i = 1; i < path.length; i++) {
        const [ax, az] = path[i - 1]!;
        const [bx, bz] = path[i]!;
        const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 8);
        for (let k = 0; k <= n; k++) {
          const x = ax + ((bx - ax) * k) / n;
          const z = az + ((bz - az) * k) / n;
          if (x < BOUNDS.minX || x > BOUNDS.maxX || z < BOUNDS.minZ || z > BOUNDS.maxZ) continue;
          expect(reachable(x, z, 1.5), `${x.toFixed()}, ${z.toFixed()}`).toBe(true);
        }
      }
  });
  it('박물관 진열장 12개 앞에 모두 설 수 있다', () => {
    expect(CASES).toHaveLength(12);
    for (const c of CASES)
      for (const s of [-1, 1]) expect(reachable(c.x, c.z + s * (CASE_RANGE - 0.8), 0.8), `${c.x}, ${c.z}`).toBe(true);
    // 진열장 앞에 섰을 때 옆 진열장과 헷갈리지 않는다.
    for (const [i, a] of CASES.entries())
      for (const b of CASES.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(CASE_RANGE * 2);
  });
  it('DDP 두 건물 사이로 지나가고, 호수와 연못에는 들어갈 수 없다', () => {
    expect(reachable((DDP[0].x + DDP[1].x) / 2, DDP[0].z, 1)).toBe(true);
    for (const p of PONDS) expect(reachable(p.x, p.z, 3)).toBe(false);
  });
  it('행인이 다니는 길에 장애물이 없다', () => {
    const walks = createWalks(world);
    expect(walks.length).toBeGreaterThan(50);
    for (const w of walks) for (const t of [0, 0.25, 0.5, 0.75, 1]) expect(world.blocked(w.ax + (w.bx - w.ax) * t, w.az + (w.bz - w.az) * t, 0.5)).toBe(false);
  });
  it('인왕산 성벽 양쪽에 모두 갈 수 있다', () => {
    const [x, z] = FORTRESS[0][70]!;
    expect(reachable(x - 5, z, 2)).toBe(true);
    expect(reachable(x + 5, z, 2)).toBe(true);
  });
  it('명소 시설이 건물, 도로, 산책로와 겹치지 않는다', () => {
    for (const b of BUILDINGS) expect(nearSite(b.x, b.z, Math.max(b.w, b.d) / 2)).toBe(false);
    for (const line of FORTRESS)
      for (const [x, z] of line) for (const t of TRAILS) expect(distanceToPath(x, z, t)).toBeGreaterThan(2.4);
    for (const h of HOUSES) {
      expect(h.x - h.w / 2).toBeGreaterThan(BUKCHON.minX);
      for (const r of ROADS) expect(distanceToPath(h.x, h.z, r.path)).toBeGreaterThan(r.width / 2 + h.w / 2);
    }
  });
  it('강 한가운데에는 갈 수 없다', () => {
    for (const x of [-200, -60, 200, 300, 480]) expect(reachable(x, riverZ(x), 3)).toBe(false);
  });
  it('일반 건물이 서로 겹치지 않는다', () => {
    // 건물이 많아 쌍마다 expect를 부르면 느리다. 모든 쌍을 비교하고 겹친 것만 모아 한 번에 확인한다.
    const overlaps: string[] = [];
    for (let i = 0; i < BUILDINGS.length; i++)
      for (let j = i + 1; j < BUILDINGS.length; j++) {
        const [a, b] = [BUILDINGS[i]!, BUILDINGS[j]!];
        if (Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.z - b.z) < (a.d + b.d) / 2) overlaps.push(`${i}-${j}`);
      }
    expect(BUILDINGS.length).toBeGreaterThan(300);
    expect(overlaps).toEqual([]);
  });
});

describe('지형', () => {
  it('다리는 네 구간이고 양 끝이 땅과 이어진다', () => {
    expect(SPANS.map((s) => s.x)).toEqual([-380, -380, 60, 370]);
    for (const s of SPANS) {
      for (const z of [s.z0, s.z1]) {
        expect(shoreDistance(s.x, z)).toBeGreaterThan(0);
        expect(Math.abs(deckHeight(s, z) - groundAt(s.x, z))).toBeLessThan(0.05);
      }
      expect(heightAt(s.x, (s.z0 + s.z1) / 2)).toBeGreaterThan(1);
    }
  });
  it('강가 도로가 물에 잠기지 않고 건물이 산이나 강에 서지 않는다', () => {
    for (const b of BUILDINGS) expect(groundAt(b.x, b.z)).toBe(0);
    for (const t of TREES) expect(groundAt(t.x, t.z)).toBeGreaterThanOrEqual(0);
    for (const r of ROADS) for (const [x, z] of r.path) expect(heightAt(x, z)).toBeGreaterThanOrEqual(0);
  });
  it('건물이 도로를 막지 않는다', () => {
    for (const b of BUILDINGS)
      for (const r of ROADS) expect(distanceToPath(b.x, b.z, r.path)).toBeGreaterThan(r.width / 2 + Math.max(b.w, b.d) / 2);
  });
});

describe('이동과 충돌', () => {
  const run = (from: { x: number; z: number }, yaw: number, seconds: number) => {
    const p = new Player({ ...from, yaw }, world, heightAt);
    for (let i = 0; i < seconds * 60; i++) p.update(1 / 60, { x: 0, y: 1, run: true }, yaw);
    return p;
  };
  it('달리기 속도가 9 m/s다', () => {
    const p = run({ x: -130, z: -205 }, 0, 2);
    expect(p.speed).toBeCloseTo(RUN_SPEED, 1);
  });
  it('오른쪽 입력은 카메라의 오른쪽으로 간다', () => {
    const p = new Player({ x: -130, z: -220, yaw: Math.PI }, world, heightAt);
    for (let i = 0; i < 30; i++) p.update(1 / 60, { x: 1, y: 0, run: false }, Math.PI); // 북쪽을 볼 때 오른쪽은 동쪽
    expect(p.x).toBeGreaterThan(-129);
  });
  it('광화문 가운데 문은 지나가고 벽은 막힌다', () => {
    expect(run({ x: PALACE.x, z: -255 }, Math.PI, 4).z).toBeLessThan(-285);
    const wall = PALACE.x + (GATE_ARCHES[0].x + GATE_ARCHES[1].x) / 2;
    expect(run({ x: wall, z: -262 }, Math.PI, 4).z).toBeGreaterThan(PALACE.z + PALACE.gateDepth / 2);
  });
  it('숭례문 홍예문과 박물관 문은 지나가고 박물관 벽은 막힌다', () => {
    expect(run({ x: SUNGNYEMUN.x, z: SUNGNYEMUN.z + 14 }, Math.PI, 4).z).toBeLessThan(SUNGNYEMUN.z - 8);
    expect(run({ x: MUSEUM.x, z: MUSEUM.z - 34 }, 0, 3).z).toBeGreaterThan(MUSEUM.z - 12);
    expect(run({ x: MUSEUM.x + 17.5, z: MUSEUM.z - 32 }, 0, 3).z).toBeLessThan(MUSEUM.z - MUSEUM.d / 2);
  });
  it('청계천에는 빠지지 않고 다리로는 건넌다', () => {
    expect(run({ x: 60, z: -196 }, 0, 3).z).toBeLessThan(-190);
    expect(run({ x: 20, z: -200 }, 0, 4).z).toBeGreaterThan(-175);
  });
  it.each(RIVER_BRIDGES.map((b) => [b.name, b.x] as const))('%s를 달려서 건넌다', (_, x) => {
    const start = riverZ(x) - 90;
    expect(run({ x, z: start }, 0, 22).z).toBeGreaterThan(riverZ(x) + 80);
  });
  it('강물에는 들어가지 못하고 물가를 따라 미끄러진다', () => {
    const p = run({ x: 200, z: 150 }, 0.6, 12);
    expect(heightAt(p.x, p.z)).toBeGreaterThanOrEqual(WADE_LIMIT);
    expect(p.x).toBeGreaterThan(225);
  });
  it('어느 방향으로 오래 달려도 맵 안에 있고 벽에 박히지 않는다', () => {
    for (let a = 0; a < 16; a++) {
      const p = run(START, (a / 16) * Math.PI * 2, 30);
      expect(p.x).toBeGreaterThanOrEqual(BOUNDS.minX);
      expect(p.z).toBeLessThanOrEqual(BOUNDS.maxZ);
      expect(world.blocked(p.x, p.z, PLAYER_RADIUS - 0.05)).toBe(false);
    }
  });
  it('카메라는 벽 앞에서 멈춘다', () => {
    const b = BUILDINGS[0]!;
    const from = { x: b.x + b.w / 2 + 2, y: 1.6, z: b.z };
    const f = world.clearFraction(from, { x: b.x, y: 1.6, z: b.z }, 0.3);
    expect(f).toBeGreaterThan(0);
    expect(f).toBeLessThan(0.4);
  });
});

describe('국보 배치', () => {
  it('시드가 같으면 위치가 같고, 다르면 바뀐다', () => {
    const key = (seed: number) => JSON.stringify(chooseSpots(TREASURES, seed).map((c) => c.spot));
    expect(key(5)).toBe(key(5));
    expect(new Set(Array.from({ length: 40 }, (_, i) => key(i))).size).toBeGreaterThan(5);
  });
  it('국보 12점의 번호와 이름이 겹치지 않고 빠진 내용이 없다', () => {
    expect(TREASURES.map((t) => t.signal)).toEqual(Array.from({ length: 12 }, (_, i) => i + 1));
    for (const key of ['id', 'name'] as const) expect(new Set(TREASURES.map((t) => t[key])).size).toBe(12);
    for (const t of TREASURES) {
      for (const text of [t.era, t.holder, t.description]) expect(text.length).toBeGreaterThan(1);
      expect(t.sourceUrl).toMatch(/^https:/);
    }
  });
  it('어떤 시드에서도 국보끼리 충분히 떨어진다', () => {
    for (let seed = 0; seed < 300; seed++) {
      const spots = chooseSpots(TREASURES, seed).map((c) => c.spot);
      for (const [i, a] of spots.entries())
        for (const b of spots.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(MIN_TREASURE_GAP);
    }
  });
  it('힌트로 쓰는 동네 이름이 한곳에 몰리지 않는다', () => {
    const count = new Map<string, number>();
    for (const s of TREASURES.flatMap((t) => t.spots)) count.set(areaName(s.x, s.z), (count.get(areaName(s.x, s.z)) ?? 0) + 1);
    expect(count.size).toBeGreaterThanOrEqual(10);
    expect(Math.max(...count.values())).toBeLessThanOrEqual(7);
  });
});
