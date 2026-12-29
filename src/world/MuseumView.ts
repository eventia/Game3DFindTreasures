import * as THREE from 'three';
import { createTreasure } from '../models/treasures';
import { CASE_SIZE, CASES, MUSEUM } from './sites';

/** 이보다 멀면 진열장 속을 그리지 않는다. */
const VISIBLE_DISTANCE = 90;

/** 진열장의 유리, 돌아온 국보, 지금 채울 수 있는 진열장의 표시. */
export class MuseumView {
  readonly root = new THREE.Group();
  private readonly shelves: { id: string; model: THREE.Group; marker: THREE.Mesh }[];

  /** ids는 신호 번호 순서다. */
  constructor(ids: readonly string[]) {
    const markerShape = new THREE.ConeGeometry(0.32, 0.6, 4);
    const markerColor = new THREE.MeshBasicMaterial({ color: '#ffd34d' });
    this.shelves = ids.map((id, i) => {
      const { x, z } = CASES[i]!;
      const model = createTreasure(id);
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      model.scale.setScalar(Math.min(1, 1.4 / size.y, 1.6 / Math.hypot(size.x, size.z)));
      model.position.set(x, 1.08, z);
      // 지붕 그림자를 받지 않게 해서 조명을 비춘 것처럼 보이게 한다.
      model.traverse((o) => (o.receiveShadow = o.castShadow = false));
      const marker = new THREE.Mesh(markerShape, markerColor);
      marker.rotation.x = Math.PI;
      marker.position.set(x, 3.4, z);
      this.root.add(model, marker);
      return { id, model, marker };
    });
    const glass = new THREE.InstancedMesh(
      new THREE.BoxGeometry(CASE_SIZE, 1.55, CASE_SIZE),
      new THREE.MeshLambertMaterial({ color: '#d6ecf2', transparent: true, opacity: 0.16, depthWrite: false }),
      CASES.length,
    );
    CASES.forEach(({ x, z }, i) => glass.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 1.85, z)));
    glass.computeBoundingSphere();
    this.root.add(glass);
  }

  update(time: number, player: { x: number; z: number }, returned: readonly string[], bag: readonly string[]): void {
    this.root.visible = Math.hypot(player.x - MUSEUM.x, player.z - MUSEUM.z) < VISIBLE_DISTANCE;
    if (!this.root.visible) return;
    for (const { id, model, marker } of this.shelves) {
      model.visible = returned.includes(id);
      model.rotation.y = time * 0.4;
      marker.visible = bag.includes(id);
      marker.position.y = 3.4 + Math.sin(time * 3) * 0.15;
      marker.rotation.y = time * 1.5;
    }
  }
}
