import * as THREE from 'three';
import { Brush, Builder, SOLID } from '../models/Builder';
import { heightAt } from './layout';
import type { Walk } from './walks';

const COATS = ['#d96f5a', '#5b87b5', '#e0b34f', '#6fa58a', '#8a77ad', '#e9e2d2', '#59616e', '#d98fa8'];
const SPEED = 1.3;

const geometryOf = (draw: (b: Brush) => void): THREE.BufferGeometry => {
  const builder = new Builder();
  draw(new Brush(builder));
  return (builder.build().children[0] as THREE.Mesh).geometry;
};

/** 거리를 오가는 사람들. 가까운 사람만 그린다. 길을 막지 않는다. */
export class WalkersView {
  readonly root = new THREE.Group();
  private readonly coats: THREE.InstancedMesh;
  private readonly rest: THREE.InstancedMesh;
  private readonly matrix = new THREE.Matrix4();
  private readonly color = new THREE.Color();

  constructor(private readonly walks: readonly Walk[]) {
    const coat = geometryOf((b) => {
      b.cylinder(0.2, 0.3, 0.72, '#ffffff', 0, 0.74, 0, 7);
      for (const s of [-1, 1]) b.at(s * 0.29, 0.82, 0, [0, 0, s * 0.14]).box(0.12, 0.58, 0.15, '#ffffff');
    });
    const rest = geometryOf((b) => {
      b.ball(0.2, '#f0c9a4', 0, 1.65, 0);
      b.ball(0.22, '#3a2c26', 0, 1.72, -0.05);
      for (const s of [-1, 1]) b.box(0.15, 0.76, 0.18, '#3b4356', s * 0.11, 0, 0);
    });
    this.coats = new THREE.InstancedMesh(coat, SOLID, walks.length);
    this.rest = new THREE.InstancedMesh(rest, SOLID, walks.length);
    for (const m of [this.coats, this.rest]) {
      m.frustumCulled = false;
      m.castShadow = true;
      m.setColorAt(0, this.color.set('#ffffff'));
      this.root.add(m);
    }
  }

  update(time: number, player: { x: number; z: number }, range: number): void {
    let count = 0;
    this.walks.forEach((w, i) => {
      const length = Math.hypot(w.bx - w.ax, w.bz - w.az);
      const cycle = (time * SPEED + i * 17) % (length * 2);
      const back = cycle > length;
      const t = (back ? length * 2 - cycle : cycle) / length;
      const x = w.ax + (w.bx - w.ax) * t;
      const z = w.az + (w.bz - w.az) * t;
      if (Math.hypot(x - player.x, z - player.z) > range) return;
      const yaw = Math.atan2(w.bx - w.ax, w.bz - w.az) + (back ? Math.PI : 0);
      this.matrix.makeRotationY(yaw + Math.sin(time * 7 + i) * 0.06);
      this.matrix.setPosition(x, heightAt(x, z) + Math.abs(Math.sin(time * 5 + i)) * 0.06, z);
      this.coats.setMatrixAt(count, this.matrix);
      this.rest.setMatrixAt(count, this.matrix);
      this.coats.setColorAt(count, this.color.set(COATS[i % COATS.length]!));
      this.rest.setColorAt(count, this.color.set('#ffffff'));
      count++;
    });
    for (const m of [this.coats, this.rest]) {
      m.count = count;
      m.visible = count > 0;
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor!.needsUpdate = true;
    }
  }
}
