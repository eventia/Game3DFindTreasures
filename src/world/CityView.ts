import * as THREE from 'three';
import { createRandom } from '../core/random';
import { RETURN_POINT } from '../data/landmarks';
import { Brush, Builder, FOLIAGE, SOLID } from '../models/Builder';
import { hall, roof } from '../models/hanok';
import { createLand } from './LandView';
import { createLandmarks } from './LandmarkView';
import { BRIDGES, BRIDGE_WIDTH, BUILDINGS, GATE_ARCHES, PALACE, ROCKS, STREAM, TREES } from './layout';
import { groundAt } from './terrain';

/** 거리에 따라 끌 수 있는 덩어리. far보다 멀면 그리지 않는다. */
export type Cullable = { object: THREE.Object3D; center: THREE.Vector3; radius: number; far: number };
export type City = { root: THREE.Group; cullables: Cullable[] };

/** layout.ts와 terrain.ts의 배치를 3D로 그린다. */
export function createCity(treeDistance: number): City {
  const root = new THREE.Group();
  const cullables: Cullable[] = [];
  const add = (group: THREE.Group, far: number) => {
    for (const object of group.children) {
      const mesh = object as THREE.Mesh | THREE.InstancedMesh;
      if (!(mesh instanceof THREE.InstancedMesh)) mesh.geometry.computeBoundingSphere();
      const { center, radius } = (mesh instanceof THREE.InstancedMesh ? mesh : mesh.geometry).boundingSphere!;
      cullables.push({ object, center: center.clone(), radius, far });
    }
    root.add(group);
  };
  root.add(createLand(), createLandmarks());
  add(createBuildings(), 900);

  const detail = new Builder(110);
  const b = new Brush(detail);
  palace(b);
  stream(b);
  rocks(b);
  returnBooth(b);
  root.add(detail.build(SOLID));
  add(createTrees(), treeDistance);
  return { root, cullables };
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

/** 옆면에는 창문을, 윗면에는 무늬의 흰 구석을 입혀 재질 하나로 그리는 상자. */
function buildingBox(): THREE.BoxGeometry {
  const box = new THREE.BoxGeometry(1, 1, 1);
  const uv = box.getAttribute('uv');
  const normal = box.getAttribute('normal');
  for (let i = 0; i < uv.count; i++) if (Math.abs(normal.getY(i)) > 0.5) uv.setXY(i, 0.01, 0.005);
  box.clearGroups();
  return box;
}

function createBuildings(): THREE.Group {
  const group = new THREE.Group();
  const material = new THREE.MeshLambertMaterial({ map: windowTexture() });
  const palette = ['#f0e3cf', '#e8d3bd', '#dfe4e6', '#f3ece0', '#d9c4b2', '#c9d5da', '#efd9c0', '#e6ddd0'];
  // 구역별로 나눠 화면 밖 건물은 건너뛴다.
  const zones = new Map<string, (typeof BUILDINGS)[number][]>();
  for (const b of BUILDINGS) {
    const key = `${Math.floor(b.x / 180)},${Math.floor(b.z / 180)}`;
    const zone = zones.get(key);
    if (zone) zone.push(b);
    else zones.set(key, [b]);
  }
  const matrix = new THREE.Matrix4();
  const color = new THREE.Color();
  const box = buildingBox();
  for (const zone of zones.values()) {
    const mesh = new THREE.InstancedMesh(box, material, zone.length);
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

const GREENS = ['#5f9c57', '#74ad5c', '#4f8d5a', '#8bb65f'];
const YELLOWS = ['#e0b04a', '#d8a23c', '#e8bd58'];

function treeTemplate(kind: 'round' | 'cone', color: string): Builder {
  const builder = new Builder();
  const g = new Brush(builder);
  g.cylinder(0.18, 0.28, 1.8, '#7a5a3c', 0, 0, 0, 5);
  if (kind === 'round') {
    g.ball(1.5, color, 0, 2.8, 0, 0);
    g.ball(1.1, color, 0.6, 3.8, 0.2, 0);
  } else {
    g.cylinder(0, 1.6, 2.4, color, 0, 1.3, 0, 6);
    g.cylinder(0, 1.2, 2.1, color, 0, 2.7, 0, 6);
  }
  return builder;
}

function createTrees(): THREE.Group {
  const random = createRandom(41);
  const templates = new Map<string, Builder>();
  const leaves = new Builder(110);
  const matrix = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  for (const t of TREES) {
    const colors = t.ginkgo ? YELLOWS : GREENS;
    const color = colors[Math.floor(random() * colors.length)]!;
    const key = t.kind + color;
    let template = templates.get(key);
    if (!template) templates.set(key, (template = treeTemplate(t.kind, color)));
    turn.setFromAxisAngle(up, random() * 6);
    matrix.compose(new THREE.Vector3(t.x, groundAt(t.x, t.z) - 0.15, t.z), turn, new THREE.Vector3(t.scale, t.scale, t.scale));
    leaves.stamp(template, matrix);
  }
  return leaves.build(FOLIAGE);
}

function rocks(b: Brush): void {
  const random = createRandom(53);
  for (const r of ROCKS) {
    const g = b.at(r.x, groundAt(r.x, r.z), r.z, [random(), random() * 6, random() * 0.4]);
    g.ball(r.r, random() > 0.5 ? '#c6c1b4' : '#b8b2a5', 0, 0, 0, 0);
  }
}

function returnBooth(b: Brush): void {
  const g = b.at(RETURN_POINT.x, 0, RETURN_POINT.z);
  g.box(3, 0.95, 1.2, '#5a4636');
  g.box(3.2, 0.08, 1.4, '#d9b45a', 0, 0.95, 0);
  for (const x of [-1.7, 1.7]) for (const z of [-1, 1]) g.cylinder(0.06, 0.06, 2.6, '#e9e5da', x, 0, z, 6);
  roof(g.at(0, 2.6, 0), 4.6, 3.2, 1, 0, '#a63a2c');
}
