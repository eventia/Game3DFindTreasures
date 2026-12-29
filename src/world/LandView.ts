import * as THREE from 'three';
import { createRandom } from '../core/random';
import { Brush, Builder, SOLID } from '../models/Builder';
import { PALACE, RESERVED, ROADS } from './layout';
import {
  deckHeight, GRID, groundAt, heightAt, INWANG, RIVER_WATER, shoreDistance, SPANS, STREAM, TRAILS, YEOUIDO,
  type Path, type Span,
} from './terrain';

/** 땅, 물, 도로, 산책로, 한강 다리. */
export function createLand(): THREE.Group {
  const land = new THREE.Group();
  land.add(createGround(), createWater(), createPaths(), createBridges(), createMountains());
  return land;
}

function groundTone(x: number, y: number, z: number): string {
  const inStream = x > STREAM.x0 - 1 && x < STREAM.x1 + 1 && Math.abs(z - STREAM.z) < STREAM.halfWidth + 1;
  if (inStream && y < -0.1) return '#bdb5a3';
  if (y < -0.25) return '#cdbb8f'; // 물가 모래
  if (Math.hypot(x - INWANG.x, z - INWANG.z) < 48) return '#b9b4a7'; // 인왕산 바위
  if (y > 0.3) return '#7dae67';
  if (Math.abs(x - PALACE.x) < 56 && z < PALACE.z && z > PALACE.z - 86) return '#e0d2ae';
  const shore = shoreDistance(x, z);
  const inYeouido = Math.abs(x - YEOUIDO.x) < YEOUIDO.rx && Math.abs(z - YEOUIDO.z) < YEOUIDO.rz;
  if (shore < 19 || inYeouido) return '#93c47a'; // 한강공원과 여의도
  if (RESERVED.some((r) => Math.hypot(x - r.x, z - r.z) < r.r)) return '#98c680';
  return '#d6d0c1';
}

/** 160 m 구역으로 나눠서 화면 밖은 그리지 않는다. */
function createGround(): THREE.Group {
  const random = createRandom(3);
  const { xs, zs } = GRID;
  const tiles = new Map<string, { position: number[]; color: number[] }>();
  const c = new THREE.Color();
  for (let i = 0; i + 1 < xs.length; i++) {
    for (let j = 0; j + 1 < zs.length; j++) {
      const [x0, x1, z0, z1] = [xs[i]!, xs[i + 1]!, zs[j]!, zs[j + 1]!];
      const p = [
        [x0, GRID.at(i, j), z0],
        [x0, GRID.at(i, j + 1), z1],
        [x1, GRID.at(i + 1, j + 1), z1],
        [x1, GRID.at(i + 1, j), z0],
      ] as const;
      const key = `${Math.floor(x0 / 160)},${Math.floor(z0 / 160)}`;
      let tile = tiles.get(key);
      if (!tile) tiles.set(key, (tile = { position: [], color: [] }));
      // 대각선 방향이 terrain.ts의 groundAt과 같아야 한다.
      for (const t of [[0, 1, 2], [0, 2, 3]] as const) {
        const [a, b, d] = [p[t[0]], p[t[1]], p[t[2]]];
        c.set(groundTone((a[0] + b[0] + d[0]) / 3, (a[1] + b[1] + d[1]) / 3, (a[2] + b[2] + d[2]) / 3));
        c.offsetHSL(0, 0, (random() - 0.5) * 0.02);
        for (const v of [a, b, d]) {
          tile.position.push(...v);
          tile.color.push(c.r, c.g, c.b);
        }
      }
    }
  }
  const group = new THREE.Group();
  for (const tile of tiles.values()) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(tile.position, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(tile.color, 3));
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, SOLID);
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}

function createWater(): THREE.Group {
  const group = new THREE.Group();
  const plane = (x0: number, x1: number, z0: number, z1: number, y: number, color: string) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.MeshLambertMaterial({ color }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  plane(STREAM.x0, STREAM.x1, STREAM.z - STREAM.halfWidth, STREAM.z + STREAM.halfWidth, STREAM.water, '#58b7d8');
  plane(-920, 920, 60, 310, RIVER_WATER, '#4fa3c7');
  return group;
}

/** 꺾은선을 따라가는 띠. 땅 높이를 따라가고, 꺾이는 곳은 이어 붙인다. */
function ribbon(b: Brush, path: Path, width: number, lift: number, color: string, step: number, height = heightAt): void {
  const points: [number, number][] = [];
  for (let i = 1; i < path.length; i++) {
    const [ax, az] = path[i - 1]!;
    const [bx, bz] = path[i]!;
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) points.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
  }
  const position: number[] = [];
  let before: number[][] | null = null;
  points.forEach(([x, z], i) => {
    const [px, pz] = points[Math.max(0, i - 1)]!;
    const [nx, nz] = points[Math.min(points.length - 1, i + 1)]!;
    const length = Math.hypot(nx - px, nz - pz);
    const ox = ((nz - pz) / length) * (width / 2);
    const oz = (-(nx - px) / length) * (width / 2);
    const edge = [[x + ox, z + oz], [x - ox, z - oz]].map(([ex, ez]) => [ex!, height(ex!, ez!) + lift, ez!]);
    if (before) position.push(...before[0]!, ...before[1]!, ...edge[1]!, ...before[0]!, ...edge[1]!, ...edge[0]!);
    before = edge;
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  b.shape(geometry, color);
}

function createPaths(): THREE.Group {
  const builder = new Builder();
  const b = new Brush(builder);
  ROADS.forEach((road, i) => {
    // 교차로에서 겹치는 면이 깜빡이지 않도록 도로마다 높이를 조금씩 다르게 한다.
    const lift = 0.03 + i * 0.005;
    // 다리 가장자리에서 땅 높이가 섞이지 않게 도로 가운데의 높이를 쓴다.
    const bridge = SPANS.some((s) => s.x === road.path[0]![0] && s.x === road.path[1]![0]);
    const level = bridge ? (_: number, z: number) => heightAt(road.path[0]![0], z) : () => 0;
    ribbon(b, road.path, road.width, lift, '#73777e', bridge ? 5 : 40, level);
    for (let k = 1; k < road.path.length; k++) {
      const [ax, az] = road.path[k - 1]!;
      const [bx, bz] = road.path[k]!;
      const length = Math.hypot(bx - ax, bz - az);
      for (let t = 4; t < length - 5; t += 14) {
        const at = (d: number): [number, number] => [ax + ((bx - ax) * d) / length, az + ((bz - az) * d) / length];
        ribbon(b, [at(t), at(t + 4)], 0.3, 0.17, '#efeadb', 4, level);
      }
    }
  });
  for (const trail of TRAILS) ribbon(b, trail, 3.4, 0.12, '#d9c69a', 1.5, groundAt);
  const group = builder.build(SOLID);
  for (const m of group.children) m.castShadow = false;
  return group;
}

function createBridges(): THREE.Group {
  const builder = new Builder(220);
  const b = new Brush(builder);
  for (const s of SPANS) bridge(b, s);
  return builder.build(SOLID);
}

function bridge(b: Brush, s: Span): void {
  const step = 5;
  const n = Math.round((s.z1 - s.z0) / step);
  const seoulRed = '#c4493a';
  const main = s.z1 - s.z0 > 55;
  for (let i = 0; i < n; i++) {
    const za = s.z0 + ((s.z1 - s.z0) * i) / n;
    const zb = s.z0 + ((s.z1 - s.z0) * (i + 1)) / n;
    const [ya, yb] = [deckHeight(s, za), deckHeight(s, zb)];
    const length = Math.hypot(zb - za, yb - ya) + 0.06;
    const part = b.at(s.x, (ya + yb) / 2, (za + zb) / 2, [-Math.atan2(yb - ya, zb - za), 0, 0]);
    part.box(s.width, 1, length, '#c9c4b7', 0, -1.01, 0);
    for (const side of [-1, 1]) {
      part.box(0.3, 0.14, length, '#e9e5da', side * (s.width / 2 - 0.2), 0.8, 0);
      part.box(0.24, 0.8, 0.24, '#d4cfc1', side * (s.width / 2 - 0.2), 0, 0);
    }
    // 물속 기둥
    if (i % 4 === 2) b.box(s.width * 0.7, ya + 5, 2, '#b5b0a3', s.x, -6, (za + zb) / 2);
  }
  // 여의도 다리에는 붉은 아치를 세워 멀리서도 구별되게 한다.
  if (s.x !== -380 || !main) return;
  const middle = (s.z0 + s.z1) / 2;
  const reach = (s.z1 - s.z0) / 2 - 8;
  for (const side of [-1, 1]) {
    const x = s.x + side * (s.width / 2 - 0.2);
    let last: THREE.Vector3 | null = null;
    for (let i = 0; i <= 14; i++) {
      const t = i / 7 - 1;
      const z = middle + t * reach;
      const point = new THREE.Vector3(x, deckHeight(s, z) + 12 * (1 - t * t), z);
      if (last) {
        const along = point.clone().sub(last);
        const c = last.clone().addScaledVector(along, 0.5);
        b.at(c.x, c.y, c.z, [-Math.atan2(along.y, along.z), 0, 0]).box(0.7, 0.9, along.length() + 0.4, seoulRed, 0, -0.45, 0);
      }
      if (i > 1 && i < 13) b.box(0.14, point.y - deckHeight(s, z), 0.14, '#e9d8d0', x, deckHeight(s, z), z);
      last = point;
    }
  }
}

/** 갈 수 없는 먼 산. 북한산과 관악산 쪽 능선이다. */
function createMountains(): THREE.Group {
  const random = createRandom(9);
  const builder = new Builder();
  const b = new Brush(builder);
  const range = (count: number, z: number, base: number, peak: number) => {
    for (let i = 0; i < count; i++) {
      const x = -820 + (1640 * i) / (count - 1);
      const swell = Math.max(0, 1 - Math.abs(x + 60) / 520);
      const h = base + random() * 45 + swell * peak;
      b.at(x, 0, z + (random() - 0.5) * 90, [0, random() * 3, 0]).cylinder(0, 85 + random() * 50, h, i % 2 ? '#7f9f88' : '#8caa8f', 0, -4, 0, 6);
    }
  };
  range(30, -640, 50, 85);
  range(24, 660, 40, 35);
  const group = builder.build(SOLID);
  for (const m of group.children) m.castShadow = m.receiveShadow = false;
  return group;
}
