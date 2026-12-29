import { describe, expect, it } from 'vitest';
import { chooseSpots, MIN_TREASURE_GAP } from '../../src/core/Placement';
import { LANDMARKS, RETURN_POINT, START } from '../../src/data/landmarks';
import { TREASURES } from '../../src/data/treasures';
import { CollisionWorld } from '../../src/player/Collision';
import { Player, PLAYER_RADIUS, RUN_SPEED } from '../../src/player/Player';
import { BOUNDS, BUILDINGS, COLLIDERS, GATE_ARCHES, PALACE, areaName, heightAt } from '../../src/world/layout';

const world = new CollisionWorld(COLLIDERS, BOUNDS);

/** 출발점에서 1 m 격자로 걸어서 닿는 칸. */
function walkable(): (x: number, z: number, within: number) => boolean {
  const seen = new Set<string>();
  const queue: [number, number][] = [[Math.round(START.x), Math.round(START.z)]];
  seen.add(queue[0]!.join());
  for (let i = 0; i < queue.length; i++) {
    const [x, z] = queue[i]!;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx;
      const nz = z + dz;
      const key = `${nx},${nz}`;
      if (seen.has(key) || nx < BOUNDS.minX || nx > BOUNDS.maxX || nz < BOUNDS.minZ || nz > BOUNDS.maxZ) continue;
      if (Math.abs(heightAt(nx, nz) - heightAt(x, z)) > 0.7) continue;
      if (world.blocked(nx, nz, PLAYER_RADIUS) || world.blocked(x + dx / 2, z + dz / 2, PLAYER_RADIUS)) continue;
      seen.add(key);
      queue.push([nx, nz]);
    }
  }
  return (x, z, within) => {
    for (let dx = -3; dx <= 3; dx++)
      for (let dz = -3; dz <= 3; dz++) {
        const gx = Math.round(x) + dx;
        const gz = Math.round(z) + dz;
        if (Math.hypot(gx - x, gz - z) <= within && seen.has(`${gx},${gz}`)) return true;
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
  it('반환소와 명소 안내 범위에 갈 수 있다', () => {
    expect(reachable(RETURN_POINT.x, RETURN_POINT.z, 3)).toBe(true);
    for (const l of LANDMARKS) expect(l.radius).toBeGreaterThan(10);
  });
  it('일반 건물이 서로 겹치지 않는다', () => {
    for (const [i, a] of BUILDINGS.entries())
      for (const b of BUILDINGS.slice(i + 1))
        expect(Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.z - b.z) < (a.d + b.d) / 2).toBe(false);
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
  it('청계천에는 빠지지 않고 다리로는 건넌다', () => {
    expect(run({ x: 60, z: -196 }, 0, 3).z).toBeLessThan(-190);
    expect(run({ x: 20, z: -200 }, 0, 4).z).toBeGreaterThan(-175);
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
