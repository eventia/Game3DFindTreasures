import * as THREE from 'three';
import { createRandom } from '../core/random';
import { Brush, Builder, INDOOR, SOLID } from '../models/Builder';
import { hall, house, roof } from '../models/hanok';
import {
  BONGEUNSA, CASE_SIZE, CASES, FORTRESS, FORTRESS_HEIGHT, GYEONGHOERU, HOUSES, MUSEUM, MUSEUM_COLUMNS, MUSEUM_DESK, SUNGNYEMUN,
} from './sites';
import { drawModern, stationSigns } from './ModernView';
import { groundAt } from './terrain';

/** 명소와 박물관 건물. 구역마다 메시 하나로 합쳐 화면 밖은 그리지 않는다. */
export function createLandmarks(): THREE.Group {
  const builder = new Builder(110);
  const b = new Brush(builder);
  gyeonghoeru(b);
  sungnyemun(b);
  bukchon(b);
  bongeunsa(b);
  fortress(b);
  museum(b);
  drawModern(b);
  const group = builder.build(SOLID);
  const indoor = new Builder();
  museumInside(new Brush(indoor));
  group.add(...indoor.bakeShade().build(INDOOR).children);
  group.add(museumSign(), ...stationSigns());
  return group;
}

/** 경복궁 안 연못 위의 누각. */
function gyeonghoeru(b: Brush): void {
  const { x, z, w, d } = GYEONGHOERU;
  const g = b.at(x, 0, z);
  g.box(w, 0.7, d, '#cfc8b8');
  g.box(w - 1.4, 0.1, d - 1.4, '#58a9c4', 0, 0.68, 0);
  g.box(15, 0.9, 9, '#d9d3c5', 0, 0.2, 0);
  for (let i = 0; i < 6; i++) for (const s of [-1, 0, 1]) g.box(0.5, 2.6, 0.5, '#e2dccf', -6 + i * 2.4, 1, s * 3.4);
  hall(g.at(0, 3.6, 0), 14, 8.5, 3.2, 1, 0.3);
}

function sungnyemun(b: Brush): void {
  const { x, z, w, d, h, arch } = SUNGNYEMUN;
  const g = b.at(x, 0, z);
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0);
  shape.lineTo(-arch, 0);
  shape.lineTo(-arch, 3.2);
  shape.absarc(0, 3.2, arch, Math.PI, 0, true);
  shape.lineTo(arch, 0);
  shape.lineTo(w / 2, 0);
  shape.lineTo(w / 2 - 0.6, h);
  shape.lineTo(-w / 2 + 0.6, h);
  g.at(0, 0, -d / 2).shape(new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 10 }), '#cdc4b0');
  g.box(w * 0.99, 0.7, d * 1.02, '#b3a994', 0, h, 0);
  hall(g.at(0, h + 0.7, 0), 19, 8, 4.2, 2, 0);
  // 돌 줄눈과 양옆에 남은 성벽
  for (const s of [-1, 1]) {
    for (let i = 1; i < 6; i++) for (const f of [-1, 1]) g.box(w / 2 - arch - 0.9, 0.07, 0.08, '#a79d88', (s * (w / 2 + arch)) / 2, i * 1.15, (f * d) / 2);
    g.box(6, 3.6, 3, '#c2b8a3', s * (w / 2 + 3), 0, 0);
    for (let i = 0; i < 3; i++) g.box(1.5, 0.7, 0.8, '#d2c9b6', s * (w / 2 + 1.1 + i * 1.9), 3.6, 1);
  }
}

function bukchon(b: Brush): void {
  const random = createRandom(71);
  for (const h of HOUSES) {
    const g = b.at(h.x, 0, h.z, [0, h.turned ? Math.PI / 2 : random() < 0.5 ? Math.PI : 0, 0]);
    house(g, h.turned ? h.d : h.w, h.turned ? h.w : h.d, h.h);
    // 장독대
    if (random() < 0.5) for (let i = 0; i < 3; i++) g.cylinder(0.2, 0.17, 0.4 + random() * 0.25, '#6d4a35', -3 + i * 0.52, 0, (h.turned ? h.w : h.d) / 2 + 0.35, 8);
  }
}

function bongeunsa(b: Brush): void {
  const g = b.at(BONGEUNSA.x, 0, BONGEUNSA.z);
  g.box(40, 0.06, 44, '#ddd1b2', 0, 0, 10);
  // 일주문
  for (const s of [-1, 1]) {
    g.cylinder(0.32, 0.36, 4.2, '#a63a2c', s * 3.6, 0, 32, 8);
    g.box(1.1, 0.5, 1.1, '#cfc8b8', s * 3.6, 0, 32);
  }
  g.box(8.6, 0.8, 0.9, '#2f8a74', 0, 4.1, 32);
  roof(g.at(0, 4.9, 32), 11.5, 5, 2.2);
  // 대웅전과 양옆 전각
  hall(g.at(0, 0, -12), 21, 11.5, 5.4);
  for (const s of [-1, 1]) hall(g.at(s * 27, 0, 6, [0, Math.PI / 2, 0]), 15, 6, 3.4);
  // 삼층석탑
  const tower = g.at(0, 0, 9);
  tower.box(3.4, 0.7, 3.4, '#c9c3b5');
  tower.box(2.4, 1, 2.4, '#d5cfc1', 0, 0.7, 0);
  for (let i = 0; i < 3; i++) {
    const s = 1 - i * 0.2;
    tower.box(1.6 * s, 1.1 - i * 0.15, 1.6 * s, '#d5cfc1', 0, 1.7 + i * 1.35, 0);
    tower.box(2.7 * s, 0.3, 2.7 * s, '#bdb6a6', 0, 2.75 + i * 1.3, 0);
  }
  tower.cylinder(0.05, 0.12, 1.1, '#8b8373', 0, 5.6, 0, 6);
  for (const s of [-1, 1]) {
    const lamp = g.at(s * 7, 0, 4);
    lamp.cylinder(0.45, 0.6, 0.4, '#c9c3b5', 0, 0, 0, 8);
    lamp.cylinder(0.16, 0.2, 1, '#d5cfc1', 0, 0.4, 0, 8);
    lamp.box(0.75, 0.6, 0.75, '#e8dfc4', 0, 1.4, 0);
    lamp.cylinder(0.05, 0.75, 0.45, '#bdb6a6', 0, 2, 0, 8);
  }
  // 미륵대불
  const buddha = g.at(23, 0, -26);
  const stone = '#dcd8cc';
  buddha.box(8, 1.2, 7, '#c9c3b5');
  buddha.cylinder(1.7, 2.1, 0.8, '#d5cfc1', 0, 1.2, 0, 12);
  buddha.cylinder(1.05, 1.45, 6, stone, 0, 2, 0, 10);
  buddha.ball(1.15, stone, 0, 7.7, 0);
  for (const s of [-1, 1]) buddha.at(s * 1.05, 7.2, 0.2, [0.25, 0, s * 0.16]).cylinder(0.32, 0.42, 3, stone, 0, -3, 0, 8);
  buddha.cylinder(0.35, 0.4, 0.6, stone, 0, 8.4, 0, 8);
  buddha.ball(0.85, stone, 0, 9.6, 0);
  buddha.box(2.5, 0.22, 2.5, '#cfc8b8', 0, 10.5, 0);
  // 마당 위에 걸린 연등
  const colors = ['#e2574c', '#f0b73f', '#5fae6d', '#e98bb0', '#5b9bd0'];
  for (const z of [14, 18.5, 23]) {
    for (const s of [-1, 1]) g.cylinder(0.07, 0.09, 4.4, '#8a6a4a', s * 12, 0, z, 6);
    g.box(24, 0.03, 0.03, '#5a4a3a', 0, 4.3, z);
    for (let i = 0; i < 12; i++) g.ball(0.34, colors[(i + z) % 5 | 0]!, -11 + i * 2, 3.9, z, 0);
  }
}

/** 한양도성 성벽. 비탈을 따라 계단처럼 올라간다. */
function fortress(b: Brush): void {
  const step = 3;
  for (const line of FORTRESS) {
    for (let i = 0; i + step < line.length; i += step) {
      const [ax, az] = line[i]!;
      const [bx, bz] = line[i + step]!;
      const [x, z] = [(ax + bx) / 2, (az + bz) / 2];
      const ground = groundAt(x, z);
      const g = b.at(x, ground, z, [0, Math.atan2(bx - ax, bz - az), 0]);
      const length = Math.hypot(bx - ax, bz - az) + 0.25;
      g.box(1.4, FORTRESS_HEIGHT + 1.6, length, i % 2 ? '#c4bba7' : '#cdc4b1', 0, -1.6, 0);
      g.box(0.6, 0.65, length * 0.72, '#ddd5c4', 0, FORTRESS_HEIGHT, 0);
      g.box(0.8, 0.14, length * 0.8, '#8f887a', 0, FORTRESS_HEIGHT + 0.65, 0);
    }
  }
}

function museum(b: Brush): void {
  const m = MUSEUM;
  const g = b.at(m.x, 0, m.z);
  const [hw, hd] = [m.w / 2, m.d / 2];
  const stone = '#ddd3bf';
  g.box(m.w + 8, 0.05, 20, '#e4dcc9', 0, 0, -hd - 9.5); // 앞마당
  const side = (m.w - m.door) / 2;
  for (const s of [-1, 1]) {
    g.box(side, m.h, m.wall, stone, s * (m.door / 2 + side / 2), 0, -hd);
    g.box(m.wall, m.h, m.d, stone, s * hw, 0, 0);
    // 앞면의 세로 창
    for (let i = 0; i < 5; i++) g.box(1.8, 5.4, m.wall + 0.12, '#50697d', s * (8.5 + i * 4.2), 1.6, -hd);
    g.box(0.9, m.h - 1.6, m.wall + 0.5, '#8a5a3a', s * (m.door / 2 + 0.2), 0, -hd);
  }
  g.box(m.w, m.h, m.wall, stone, 0, 0, hd);
  g.box(m.door + 1.4, 1.8, m.wall + 0.5, '#8a5a3a', 0, m.h - 1.8, -hd);
  for (const c of MUSEUM_COLUMNS) {
    b.cylinder(0.55, 0.6, m.h, '#a5493a', c.x, 0, c.z, 10);
    b.box(1.7, 0.5, 1.7, '#cfc8b8', c.x, 0, c.z);
  }
  g.box(m.w + 5, 0.9, m.d + 8.4, '#2f7a68', 0, m.h, -2);
  roof(g.at(0, m.h + 1.3, -2), m.w + 12, m.d + 17, 9);
}

/** 전시실: 바닥, 안쪽 벽, 천장, 진열장, 안내대. */
function museumInside(b: Brush): void {
  const m = MUSEUM;
  const g = b.at(m.x, 0, m.z);
  const [hw, hd] = [m.w / 2, m.d / 2];
  const wall = '#e6dcc6';
  g.box(m.w - 1, 0.06, m.d, '#b08f66'); // 마룻바닥
  g.box(6, 0.09, m.d - 3, '#8f3b32'); // 붉은 카펫
  g.box(m.w - 1, 0.1, m.d - 1, '#d9c6a2', 0, m.h - 0.3, 0); // 천장
  for (const x of [-20, -12, -4, 4, 12, 20]) for (const z of [-4, 9]) g.box(3, 0.05, 1, '#fffdf2', x, m.h - 0.36, z); // 조명판
  g.box(m.w - 1, m.h, 0.05, wall, 0, 0, hd - 0.53);
  const side = (m.w - m.door) / 2;
  for (const s of [-1, 1]) {
    g.box(0.05, m.h, m.d - 1, wall, s * (hw - 0.53), 0, 0);
    g.box(side - 0.6, m.h, 0.05, wall, s * (m.door / 2 + side / 2), 0, -hd + 0.6);
    for (const z of [-10, 1, 12]) g.box(0.1, 5, 3.4, '#8f3b32', s * (hw - 0.62), 2, z);
  }
  // 뒷벽 벽화: 산과 해
  g.box(26, 5.6, 0.1, '#efe4c8', 0, 1.8, hd - 0.66);
  for (const [x, h, c] of [[-7, 3.4, '#4c7a86'], [0, 4.4, '#3f6877'], [7, 3.4, '#4c7a86']] as const)
    g.at(x, 1.8, hd - 0.74, [0, 0, 0], [1, 1, 0.02]).cylinder(0, 4.6, h, c, 0, 0, 0, 4);
  g.at(-9.5, 6.2, hd - 0.76, [Math.PI / 2, 0, 0]).cylinder(0.8, 0.8, 0.05, '#c9483a', 0, 0, 0, 20);
  g.at(9.5, 6.2, hd - 0.76, [Math.PI / 2, 0, 0]).cylinder(0.8, 0.8, 0.05, '#f5f0e2', 0, 0, 0, 20);


  for (const c of CASES) {
    b.box(CASE_SIZE, 1, CASE_SIZE, '#4b3527', c.x, 0, c.z);
    b.box(CASE_SIZE + 0.12, 0.08, CASE_SIZE + 0.12, '#d9b45a', c.x, 1, c.z);
    b.box(CASE_SIZE + 0.12, 0.08, CASE_SIZE + 0.12, '#d9b45a', c.x, 2.62, c.z);
    for (const s of [-1, 1]) for (const t of [-1, 1]) b.box(0.06, 1.6, 0.06, '#d9b45a', c.x + (s * CASE_SIZE) / 2, 1.05, c.z + (t * CASE_SIZE) / 2);
  }
  // 안내대와 학예사 한소율. 입구 쪽 벽을 등지고 전시실을 본다.
  const desk = b.at(MUSEUM_DESK.x, 0, MUSEUM_DESK.z);
  desk.box(MUSEUM_DESK.w, 1, MUSEUM_DESK.d, '#6b4a34').box(MUSEUM_DESK.w + 0.3, 0.1, MUSEUM_DESK.d + 0.3, '#d9b45a', 0, 1, 0);
  const curator = desk.at(0, 0, -1.6);
  for (const s of [-1, 1]) {
    curator.box(0.2, 0.8, 0.24, '#2b3040', s * 0.13, 0, 0);
    curator.at(s * 0.33, 1.42, 0, [0, 0, s * 0.12]).box(0.14, 0.62, 0.18, '#3d6a78', 0, -0.62, 0);
  }
  curator.cylinder(0.24, 0.3, 0.72, '#3d6a78', 0, 0.76, 0, 8);
  curator.ball(0.24, '#f0c9a4', 0, 1.7, 0);
  curator.ball(0.26, '#2a2422', 0, 1.77, -0.06);
  for (const s of [-1, 1]) curator.ball(0.03, '#2a2422', s * 0.09, 1.7, 0.225, 0);
}

function museumSign(): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 160;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#3a271b';
  g.fillRect(0, 0, 1024, 160);
  g.strokeStyle = '#d9b45a';
  g.lineWidth = 8;
  g.strokeRect(8, 8, 1008, 144);
  g.fillStyle = '#f3dfa8';
  g.font = '700 98px "Noto Serif KR", "Nanum Myeongjo", Batang, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('서울국보박물관', 512, 86);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(15, 2.35), new THREE.MeshLambertMaterial({ map: texture, emissive: '#ffffff', emissiveMap: texture, emissiveIntensity: 0.35 }));
  sign.position.set(MUSEUM.x, MUSEUM.h - 1.45, MUSEUM.z - 23.4);
  sign.rotation.y = Math.PI;
  return sign;
}
