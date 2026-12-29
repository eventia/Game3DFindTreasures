import * as THREE from 'three';
import { createRandom } from '../core/random';
import { RETURN_POINT } from '../data/landmarks';
import { Brush, Builder, FOLIAGE, SOLID } from '../models/Builder';
import { hall, roof } from '../models/hanok';
import { BRIDGES, BRIDGE_WIDTH, BUILDINGS, GATE_ARCHES, PALACE, ROADS, STREAM, TREES, heightAt } from './layout';

/** layout.ts의 배치를 3D로 그린다. */
export function createCity(): THREE.Group {
  const city = new THREE.Group();
  city.add(createGround(), createBuildings(), createMountains());
  const builder = new Builder(80);
  const b = new Brush(builder);
  palace(b);
  stream(b);
  returnBooth(b);
  const leaves = new Builder(110);
  trees(new Brush(leaves));
  city.add(builder.build(SOLID), leaves.build(FOLIAGE), createRoads(), createWater());
  return city;
}

function lines(from: number, to: number, step: number, extra: readonly number[]): number[] {
  const list = [...extra];
  for (let v = from; v <= to; v += step) if (extra.every((e) => Math.abs(e - v) > 1)) list.push(v);
  return list.sort((a, b) => a - b);
}

/** 청계천 벽이 수직이 되도록 물길 가장자리에 격자선을 맞춘 땅. */
function createGround(): THREE.Mesh {
  const random = createRandom(3);
  const e = 0.01;
  const n = STREAM.z - STREAM.halfWidth;
  const s = STREAM.z + STREAM.halfWidth;
  const xs = lines(-430, 430, 10, [
    STREAM.x0 - e, STREAM.x0 + e, STREAM.x1 - e, STREAM.x1 + e,
    ...BRIDGES.flatMap((x) => [-1, 1].flatMap((k) => [x + (k * BRIDGE_WIDTH) / 2 - e, x + (k * BRIDGE_WIDTH) / 2 + e])),
  ]);
  const zs = lines(-460, 0, 10, [n - e, n + e, s - e, s + e]);
  const position: number[] = [];
  const color: number[] = [];
  const c = new THREE.Color();
  for (let i = 0; i + 1 < xs.length; i++) {
    for (let j = 0; j + 1 < zs.length; j++) {
      const [x0, x1, z0, z1] = [xs[i]!, xs[i + 1]!, zs[j]!, zs[j + 1]!];
      const p = [[x0, z0], [x0, z1], [x1, z1], [x1, z0]].map(([x, z]) => [x!, heightAt(x!, z!), z!]);
      for (const t of [[0, 1, 2], [0, 2, 3]] as const) {
        const y = (p[t[0]]![1]! + p[t[1]]![1]! + p[t[2]]![1]!) / 3;
        const x = (x0 + x1) / 2;
        const z = (z0 + z1) / 2;
        const inPalace = Math.abs(x - PALACE.x) < 56 && z < PALACE.z && z > PALACE.z - 86;
        const tone = y < -0.1 ? '#bdb5a3' : y > 0.3 ? '#7dae67' : inPalace ? '#e0d2ae' : '#d6d0c1';
        c.set(tone).offsetHSL(0, 0, (random() - 0.5) * 0.02);
        for (const k of t) {
          position.push(...p[k]!);
          color.push(c.r, c.g, c.b);
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, SOLID);
  mesh.receiveShadow = true;
  return mesh;
}

function windowTexture(): THREE.CanvasTexture {
  const random = createRandom(5);
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 10; j++) {
      g.fillStyle = random() > 0.5 ? '#86a9bf' : '#a2c1d2';
      g.fillRect(9 + i * 23, 8 + j * 24, 15, 14);
    }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createBuildings(): THREE.Group {
  const group = new THREE.Group();
  const wall = new THREE.MeshLambertMaterial({ map: windowTexture() });
  const top = new THREE.MeshLambertMaterial();
  const palette = ['#f0e3cf', '#e8d3bd', '#dfe4e6', '#f3ece0', '#d9c4b2', '#c9d5da', '#efd9c0', '#e6ddd0'];
  // 구역별로 나눠 화면 밖 건물은 건너뛴다.
  const zones = new Map<string, (typeof BUILDINGS)[number][]>();
  for (const b of BUILDINGS) {
    const key = `${Math.floor(b.x / 110)},${Math.floor(b.z / 110)}`;
    const zone = zones.get(key);
    if (zone) zone.push(b);
    else zones.set(key, [b]);
  }
  const matrix = new THREE.Matrix4();
  const color = new THREE.Color();
  const box = new THREE.BoxGeometry(1, 1, 1);
  for (const zone of zones.values()) {
    const mesh = new THREE.InstancedMesh(box, [wall, wall, top, top, wall, wall], zone.length);
    zone.forEach((b, i) => {
      matrix.makeScale(b.w, b.h, b.d).setPosition(b.x, b.h / 2, b.z);
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color.set(palette[Math.floor(b.tint * palette.length)]!));
    });
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  return group;
}

function createMountains(): THREE.Group {
  const random = createRandom(9);
  const builder = new Builder();
  const b = new Brush(builder);
  for (let i = 0; i < 26; i++) {
    const north = 1 - Math.abs(i - 12) / 13;
    b.at(-620 + i * 50, 0, -560 - random() * 90, [0, random() * 3, 0]).cylinder(
      0, 80 + random() * 45, 45 + random() * 45 + north * 70, i % 2 ? '#7f9f88' : '#8caa8f', 0, -4, 0, 6,
    );
  }
  const group = builder.build(SOLID);
  for (const m of group.children) m.castShadow = m.receiveShadow = false;
  return group;
}

function createRoads(): THREE.Group {
  const builder = new Builder();
  const b = new Brush(builder);
  ROADS.forEach((r, i) => {
    const alongX = r.z0 === r.z1;
    const length = alongX ? r.x1 - r.x0 : r.z1 - r.z0;
    // 교차로에서 겹치는 면이 깜빡이지 않도록 도로마다 높이를 조금씩 다르게 한다.
    const y = 0.02 + i * 0.006;
    const road = b.at((r.x0 + r.x1) / 2, y, (r.z0 + r.z1) / 2, [0, alongX ? Math.PI / 2 : 0, 0]);
    const plane = (w: number, d: number, z: number, h: number, color: string) =>
      road.at(0, h, z, [-Math.PI / 2, 0, 0]).shape(new THREE.PlaneGeometry(w, d), color);
    plane(r.width, length, 0, 0, '#73777e');
    for (let z = -length / 2 + 4; z < length / 2 - 3; z += 10) plane(0.3, 4, z, 0.075, '#efeadb');
  });
  const group = builder.build(SOLID);
  for (const m of group.children) m.castShadow = false;
  return group;
}

function createWater(): THREE.Mesh {
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(STREAM.x1 - STREAM.x0, STREAM.halfWidth * 2),
    new THREE.MeshLambertMaterial({ color: '#58b7d8' }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set((STREAM.x0 + STREAM.x1) / 2, STREAM.water, STREAM.z);
  water.receiveShadow = true;
  return water;
}

function palace(b: Brush): void {
  const g = b.at(PALACE.x, 0, PALACE.z);
  const { gateWidth: w, gateHeight: h, gateDepth: d } = PALACE;
  // 실제로 지나갈 수 있는 아치 문
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0);
  for (const a of GATE_ARCHES) {
    shape.lineTo(a.x - a.r, 0);
    shape.lineTo(a.x - a.r, 4);
    shape.absarc(a.x, 4, a.r, Math.PI, 0, true);
    shape.lineTo(a.x + a.r, 0);
  }
  shape.lineTo(w / 2, 0);
  shape.lineTo(w / 2, h);
  shape.lineTo(-w / 2, h);
  g.at(0, 0, -d / 2).shape(new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 8 }), '#d8d0bf');
  g.box(w * 1.02, 0.6, d * 1.04, '#b9b09d', 0, h, 0);
  hall(g.at(0, h + 0.6, 0), w * 0.72, d * 0.7, h * 0.62, 2, 0);

  for (const s of [-1, 1]) {
    g.box(38, PALACE.wallHeight, 1.6, '#d8d0bf', s * 37, 0, 0);
    roof(g.at(s * 37, PALACE.wallHeight, 0), 39, 4, 1.3);
    g.box(1.6, PALACE.wallHeight, 86, '#d8d0bf', s * 56, 0, -43);
    roof(g.at(s * 56, PALACE.wallHeight, -43, [0, Math.PI / 2, 0]), 87, 4, 1.3);
    hall(g.at(s * 36, 0, -46, [0, Math.PI / 2, 0]), 30, 7, 3.6);
    // 해태상
    const statue = g.at(s * 13, 0, 12);
    statue.box(2.6, 1.6, 3.4, '#cfc8b8');
    statue.at(0, 2.5, -0.35, [0, 0, 0], [0.9, 0.9, 1.25]).ball(1, '#c2bbab');
    statue.ball(0.75, '#c9c2b2', 0, 3.6, 0.75);
    statue.box(0.7, 0.45, 0.5, '#bdb5a4', 0, 3.15, 1.35);
    for (const k of [-1, 1]) {
      statue.cylinder(0.22, 0.28, 1.4, '#c2bbab', k * 0.45, 1.6, 0.85, 6);
      statue.ball(0.2, '#bdb5a4', k * 0.5, 4.2, 0.6, 0);
    }
  }
  // 근정전
  const main = g.at(0, 0, -48);
  main.box(46, 1.6, 30, '#d9d3c5');
  main.box(38, 1.4, 24, '#cfc8b8', 0, 1.6, 0);
  for (let i = 0; i < 4; i++) main.box(7, 1.6 - i * 0.4, 0.8, '#e2dccf', 0, 0, 15.4 + i * 0.8 - 1.2);
  hall(main.at(0, 3, 0), 28, 17, 6.5, 2, 0);
}

function stream(b: Brush): void {
  let start: number = STREAM.x0;
  const rail = (x0: number, x1: number, z: number) => {
    b.box(x1 - x0, 0.18, 0.4, '#d8d0bf', (x0 + x1) / 2, 0.72, z);
    b.box(x1 - x0, 0.2, 0.5, '#c4bba8', (x0 + x1) / 2, 0, z);
    for (let x = x0 + 0.2; x <= x1; x += 2.4) b.box(0.3, 0.72, 0.3, '#cbc3b2', x, 0, z);
  };
  for (const x of [...BRIDGES, STREAM.x1 + BRIDGE_WIDTH / 2]) {
    for (const s of [-1, 1]) rail(start, x - BRIDGE_WIDTH / 2, STREAM.z + s * STREAM.halfWidth);
    start = x + BRIDGE_WIDTH / 2;
  }
  for (const x of BRIDGES)
    for (const s of [-1, 1]) {
      b.box(0.4, 0.9, STREAM.halfWidth * 2 + 0.6, '#d8d0bf', x + (s * BRIDGE_WIDTH) / 2, 0, STREAM.z);
      for (const e of [-1, 1]) b.box(0.6, 1.3, 0.6, '#c4bba8', x + (s * BRIDGE_WIDTH) / 2, 0, STREAM.z + e * STREAM.halfWidth);
    }
  // 징검다리 돌
  const random = createRandom(31);
  for (let x = STREAM.x0 + 5; x < STREAM.x1; x += 9)
    b.ball(0.5 + random() * 0.6, '#aaa491', x + random() * 4, STREAM.water, STREAM.z + (random() - 0.5) * 7, 0);
}

function trees(b: Brush): void {
  const random = createRandom(41);
  const greens = ['#5f9c57', '#74ad5c', '#4f8d5a', '#8bb65f'];
  const yellows = ['#e0b04a', '#d8a23c', '#e8bd58'];
  for (const t of TREES) {
    const g = b.at(t.x, heightAt(t.x, t.z) - 0.1, t.z, [0, random() * 6, 0], [t.scale, t.scale, t.scale]);
    const color = t.ginkgo ? yellows[Math.floor(random() * 3)]! : greens[Math.floor(random() * 4)]!;
    g.cylinder(0.18, 0.28, 1.8, '#7a5a3c', 0, 0, 0, 5);
    if (t.kind === 'round') {
      g.ball(1.5, color, 0, 2.8, 0, 0);
      g.ball(1.1, color, 0.6, 3.8, 0.2, 0);
    } else {
      g.cylinder(0, 1.6, 2.4, color, 0, 1.3, 0, 6);
      g.cylinder(0, 1.2, 2.1, color, 0, 2.7, 0, 6);
    }
  }
}

function returnBooth(b: Brush): void {
  const g = b.at(RETURN_POINT.x, 0, RETURN_POINT.z);
  g.box(3, 0.95, 1.2, '#5a4636');
  g.box(3.2, 0.08, 1.4, '#d9b45a', 0, 0.95, 0);
  for (const x of [-1.7, 1.7]) for (const z of [-1, 1]) g.cylinder(0.06, 0.06, 2.6, '#e9e5da', x, 0, z, 6);
  roof(g.at(0, 2.6, 0), 4.6, 3.2, 1, 0, '#a63a2c');
}
