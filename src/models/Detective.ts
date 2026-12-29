import * as THREE from 'three';
import { Brush, Builder, SOLID } from './Builder';

const part = (draw: (b: Brush) => void): THREE.Group => {
  const builder = new Builder();
  draw(new Brush(builder));
  return builder.build(SOLID);
};

/** 주인공 탐정. 앞쪽이 +z다. 오른손에 전파탐지기를 든다. */
export class Detective {
  readonly root = new THREE.Group();
  private readonly body: THREE.Group;
  private readonly legs: THREE.Group[] = [];
  private readonly arms: THREE.Group[] = [];
  private readonly lamp: THREE.MeshBasicMaterial;
  private phase = 0;
  private stride = 0;

  constructor() {
    const coat = '#b98a52';
    this.body = part((b) => {
      b.cylinder(0.27, 0.4, 0.72, coat, 0, 0.72, 0, 8);
      b.cylinder(0.2, 0.27, 0.22, coat, 0, 1.44, 0, 8);
      b.cylinder(0.345, 0.355, 0.08, '#6d4a2a', 0, 1.04, 0, 8);
      b.ball(0.25, '#f1c9a5', 0, 1.86, 0, 2);
      b.box(0.5, 0.12, 0.34, '#9c7241', 0, 1.56, -0.02);
      b.cylinder(0.42, 0.42, 0.05, '#6d4a2a', 0, 1.98, 0, 14);
      b.cylinder(0.22, 0.27, 0.22, '#6d4a2a', 0, 2.02, 0, 12);
      b.cylinder(0.275, 0.28, 0.06, '#2d2420', 0, 2.03, 0, 12);
      for (const s of [-1, 1]) b.box(0.05, 0.05, 0.03, '#2d2420', s * 0.09, 1.84, 0.23);
      b.box(0.44, 0.5, 0.22, '#7a4b34', 0, 1.05, -0.38);
      b.box(0.46, 0.16, 0.24, '#8f5b40', 0, 1.42, -0.38);
    });
    this.root.add(this.body);
    for (const s of [-1, 1]) {
      const leg = part((b) => {
        b.box(0.17, 0.75, 0.2, '#3a4256', 0, -0.75, 0);
        b.box(0.19, 0.14, 0.34, '#4a3426', 0, -0.86, 0.06);
      });
      leg.position.set(s * 0.13, 0.86, 0);
      const arm = part((b) => {
        b.cylinder(0.08, 0.1, 0.6, coat, 0, -0.6, 0, 7);
        b.ball(0.09, '#f1c9a5', 0, -0.66, 0, 1);
      });
      arm.position.set(s * 0.33, 1.56, 0);
      arm.rotation.z = s * 0.1;
      this.legs.push(leg);
      this.arms.push(arm);
      this.body.add(arm);
      this.root.add(leg);
    }
    // 앞이 +z이므로 -x가 오른손이다.
    const detector = part((b) => {
      b.box(0.2, 0.12, 0.34, '#2f3a4a');
      b.cylinder(0.012, 0.012, 0.36, '#d6d6d6', -0.07, 0.1, 0.13, 5);
    });
    detector.position.set(0, -0.72, 0.08);
    detector.rotation.x = 1.2;
    this.lamp = new THREE.MeshBasicMaterial({ color: '#7dffb0' });
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.18), this.lamp);
    screen.position.set(0, 0.13, -0.02);
    detector.add(screen);
    this.arms[0]!.add(detector);
  }

  setLamp(color: string): void {
    this.lamp.color.set(color);
  }

  update(dt: number, speed: number): void {
    this.stride += (Math.min(speed / 9, 1) - this.stride) * (1 - Math.exp(-10 * dt));
    this.phase += dt * (speed * 1.25 + (speed > 0.3 ? 2 : 0));
    const swing = Math.sin(this.phase) * Math.min(1, this.stride * 1.6) * 0.75;
    this.legs[0]!.rotation.x = swing;
    this.legs[1]!.rotation.x = -swing;
    this.arms[1]!.rotation.x = swing * 0.9;
    this.arms[0]!.rotation.x = -1.2 + swing * 0.08;
    this.body.position.y = Math.abs(Math.cos(this.phase)) * 0.06 * Math.min(1, this.stride * 1.6);
    this.body.rotation.x = this.stride * 0.12;
  }
}
