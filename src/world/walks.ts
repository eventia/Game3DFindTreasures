import { LANDMARKS } from '../data/landmarks';
import { createRandom } from '../core/random';
import type { CollisionWorld } from '../player/Collision';
import { BOUNDS, heightAt, ROADS } from './layout';

/** 행인이 오가는 직선 길. */
export type Walk = { ax: number; az: number; bx: number; bz: number };

/** 큰길과 명소 둘레에서 장애물이 없는 구간만 고른다. */
export function createWalks(world: CollisionWorld): Walk[] {
  const random = createRandom(97);
  const walks: Walk[] = [];
  const clear = (w: Walk) => {
    const length = Math.hypot(w.bx - w.ax, w.bz - w.az);
    let before = heightAt(w.ax, w.az);
    for (let t = 0; t <= length; t += 0.7) {
      const x = w.ax + ((w.bx - w.ax) * t) / length;
      const z = w.az + ((w.bz - w.az) * t) / length;
      const h = heightAt(x, z);
      if (x < BOUNDS.minX || x > BOUNDS.maxX || z < BOUNDS.minZ || z > BOUNDS.maxZ) return false;
      if (h < -0.05 || Math.abs(h - before) > 0.35 || world.blocked(x, z, 0.6)) return false;
      before = h;
    }
    return true;
  };
  for (let i = 0; i < 400 && walks.length < 40; i++) {
    const road = ROADS[Math.floor(random() * ROADS.length)]!;
    const k = 1 + Math.floor(random() * (road.path.length - 1));
    const [ax, az] = road.path[k - 1]!;
    const [bx, bz] = road.path[k]!;
    const length = Math.hypot(bx - ax, bz - az);
    if (length < 40) continue;
    const from = random() * (length - 40);
    const side = (random() < 0.5 ? -1 : 1) * (road.width / 2 - 1);
    const ux = (bx - ax) / length;
    const uz = (bz - az) / length;
    const w = { ax: ax + ux * from - uz * side, az: az + uz * from + ux * side, bx: ax + ux * (from + 38) - uz * side, bz: az + uz * (from + 38) + ux * side };
    if (clear(w)) walks.push(w);
  }
  for (const l of LANDMARKS) {
    for (let i = 0, made = 0; i < 60 && made < 3; i++) {
      const a = random() * Math.PI * 2;
      const r = Math.sqrt(random()) * l.radius * 0.9;
      const turn = random() * Math.PI * 2;
      const ax = l.x + Math.cos(a) * r;
      const az = l.z + Math.sin(a) * r;
      const w = { ax, az, bx: ax + Math.cos(turn) * 16, bz: az + Math.sin(turn) * 16 };
      if (!clear(w)) continue;
      walks.push(w);
      made++;
    }
  }
  return walks;
}
