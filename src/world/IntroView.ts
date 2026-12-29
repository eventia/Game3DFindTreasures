import * as THREE from 'three';
import { Brush, Builder, SOLID } from '../models/Builder';
import { createTreasure } from '../models/treasures';

type Shot = { title: string; text: string; night: boolean; from: THREE.Vector3; to: THREE.Vector3; look: THREE.Vector3 };
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** 이야기 네 컷. 게임 속 서울을 그대로 무대로 쓴다. */
const SHOTS: readonly Shot[] = [
  { title: '깊은 밤, 서울국보박물관', text: '특별전에 모인 국보 12점이 하룻밤 사이에 사라졌습니다.', night: true, from: v(-55.5, 2.6, 88), to: v(-57, 2.2, 88), look: v(-62, 1.4, 99) },
  { title: '도둑의 꾀', text: '도둑은 경찰을 피해 달아나며 국보를 서울 곳곳에 숨겼습니다.', night: true, from: v(-126, 2.4, -240), to: v(-126, 2.2, -243), look: v(-122, 2.4, -258) },
  { title: '붙잡힌 도둑', text: '도둑은 잡혔지만, 국보를 숨긴 곳은 끝내 말하지 않았습니다.', night: true, from: v(-66, 2.8, -206), to: v(-64, 2.4, -207), look: v(-59.5, 1.2, -216) },
  { title: '탐정에게 온 부탁', text: '“국보에는 전파발생기가 달려 있어요. 이 탐지기가 거리를 알려 줄 거예요. 부탁드려요, 탐정님!”', night: false, from: v(-42.4, 2.3, 95.4), to: v(-43.2, 2.1, 94.6), look: v(-47, 1.35, 90.4) },
];
export const SHOT_SECONDS = 7;

const figure = (draw: (b: Brush) => void): THREE.Group => {
  const builder = new Builder();
  draw(new Brush(builder));
  return builder.build(SOLID);
};

function person(b: Brush, coat: string, legs: string, armsUp: boolean): void {
  b.cylinder(0.22, 0.31, 0.74, coat, 0, 0.76, 0, 8);
  b.ball(0.22, '#f0c9a4', 0, 1.72, 0, 2);
  for (const s of [-1, 1]) {
    b.box(0.17, 0.78, 0.2, legs, s * 0.12, 0, 0);
    if (armsUp) b.at(s * 0.32, 1.42, 0.05, [0.2, 0, -s * 0.35]).box(0.13, 0.62, 0.15, coat).ball(0.08, '#f0c9a4', 0, 0.66, 0);
    else b.at(s * 0.3, 1.4, 0.05, [-0.9, 0, s * 0.1]).box(0.13, 0.55, 0.15, coat, 0, -0.55, 0);
  }
}

function thief(armsUp: boolean): THREE.Group {
  return figure((b) => {
    person(b, '#2c2f3a', '#1d2029', armsUp);
    b.ball(0.24, '#1d2029', 0, 1.79, -0.05, 1);
    b.at(0, 1.72, 0.04).box(0.42, 0.1, 0.38, '#14161d', 0, -0.03, 0);
    for (const s of [-1, 1]) b.box(0.06, 0.035, 0.02, '#ffffff', s * 0.08, 1.72, 0.235);
  });
}

const officer = () =>
  figure((b) => {
    person(b, '#3b6ea5', '#25304a', false);
    b.cylinder(0.27, 0.24, 0.12, '#25304a', 0, 1.86, 0, 12).box(0.3, 0.04, 0.2, '#14161d', 0, 1.86, 0.2);
    b.box(0.1, 0.1, 0.02, '#f5c856', 0.1, 1.3, 0.24);
  });

const patrolCar = () =>
  figure((b) => {
    b.box(1.9, 0.62, 4.3, '#f4f6f8', 0, 0.38, 0).box(1.94, 0.2, 4.32, '#2f5d9b', 0, 0.55, 0);
    b.box(1.6, 0.55, 2.1, '#33424f', 0, 1, -0.2).box(1.66, 0.1, 2.2, '#f4f6f8', 0, 1.55, -0.2);
    for (const s of [-1, 1]) for (const t of [-1, 1]) b.at(s * 0.92, 0.36, t * 1.35, [0, 0, Math.PI / 2]).cylinder(0.36, 0.36, 0.22, '#1b1e25', 0, -0.11, 0, 12);
    for (const s of [-1, 1]) b.box(0.36, 0.16, 0.05, '#fff3c4', s * 0.65, 0.72, 2.15);
  });

export class IntroView {
  readonly root = new THREE.Group();
  index = -1;
  private time = 0;
  private readonly runner = thief(false);
  private readonly caught = thief(true);
  private readonly loot = createTreasure('moonjar');
  private readonly beacons: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];

  constructor() {
    this.loot.scale.setScalar(0.5);
    this.loot.position.set(0, 0.95, 0.42);
    this.runner.add(this.loot);
    const crown = createTreasure('crown');
    crown.position.set(-121.2, 0, -254.5);
    this.caught.position.set(-59.5, 0, -215);
    this.caught.rotation.y = -0.5;
    this.root.add(this.runner, crown, this.caught);
    for (const [x, z, turn] of [[-61.2, -215.9, 0.9], [-58, -214.4, -1.5]] as const) {
      const o = officer();
      o.position.set(x, 0, z);
      o.rotation.y = turn;
      this.root.add(o);
    }
    const car = patrolCar();
    car.position.set(-55.6, 0, -217.6);
    car.rotation.y = -0.9;
    for (const [s, color] of [[-1, '#ff3b30'], [1, '#2f7bff']] as const) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.2, 0.3), new THREE.MeshBasicMaterial({ color }));
      lamp.position.set(s * 0.36, 1.75, -0.2);
      car.add(lamp);
      this.beacons.push(lamp);
    }
    this.root.add(car);
    this.root.visible = false;
  }

  get shot(): Shot | null {
    return SHOTS[this.index] ?? null;
  }

  /** 다음 컷으로 넘긴다. 남은 컷이 없으면 false. */
  next(): boolean {
    this.index++;
    this.time = 0;
    this.root.visible = this.shot !== null;
    return this.root.visible;
  }

  stop(): void {
    this.index = -1;
    this.root.visible = false;
  }

  /** 컷이 끝났으면 true. calm이면 카메라와 불빛이 움직이지 않는다. */
  update(dt: number, camera: THREE.PerspectiveCamera, calm: boolean): boolean {
    const shot = this.shot;
    if (!shot) return true;
    this.time += dt;
    const t = calm ? 0.5 : Math.min(1, this.time / SHOT_SECONDS);
    camera.position.lerpVectors(shot.from, shot.to, t);
    camera.lookAt(shot.look);
    const step = calm ? 0 : Math.abs(Math.sin(this.time * 9)) * 0.08;
    if (this.index === 0) {
      this.runner.position.set(-62, step, 109 - t * 17);
      this.runner.rotation.y = Math.PI;
    } else {
      this.runner.position.set(-120.2, 0, -255);
      this.runner.rotation.y = -1.2;
    }
    this.loot.visible = this.index === 0;
    this.beacons.forEach((b, i) => {
      const on = calm || Math.floor(this.time * 2.2) % 2 === i;
      b.material.color.set(on ? ['#ff3b30', '#2f7bff'][i]! : '#3a3f4c');
    });
    return this.time >= SHOT_SECONDS;
  }
}
