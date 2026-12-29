import * as THREE from 'three';
import { BEAM_RANGE, type PlacedTreasure } from '../core/GameState';
import { distanceBetween, type Point3 } from '../core/Detector';
import { createTreasure } from '../models/treasures';

/** 길에 놓인 국보와, 가까이 갔을 때 나타나는 빛기둥. */
export class TreasureView {
  readonly root = new THREE.Group();
  private readonly glow = new THREE.Group();
  private readonly beam: THREE.MeshBasicMaterial;
  private readonly ring: THREE.MeshBasicMaterial;
  private opacity = 0;

  constructor(readonly treasure: PlacedTreasure) {
    const model = createTreasure(treasure.id);
    model.scale.setScalar(0.75);
    this.beam = new THREE.MeshBasicMaterial({
      color: '#ffe28a', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false,
    });
    this.ring = new THREE.MeshBasicMaterial({ color: '#ffd34d', transparent: true, opacity: 0 });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.75, 9, 18, 1, true), this.beam);
    beam.position.y = 4.5;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.04, 6, 32), this.ring);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.08;
    this.glow.add(beam, ring);
    this.root.add(model, this.glow);
    const { x, y, z } = treasure.position;
    this.root.position.set(x, y, z);
  }

  update(dt: number, time: number, player: Point3, visible: boolean): void {
    this.root.visible = visible;
    if (!visible) return;
    const near = distanceBetween(player, this.treasure.position) <= BEAM_RANGE;
    this.opacity += ((near ? 1 : 0) - this.opacity) * (1 - Math.exp(-5 * dt));
    this.glow.visible = this.opacity > 0.01;
    this.beam.opacity = this.opacity * 0.28;
    this.ring.opacity = this.opacity;
    this.glow.scale.setScalar(1 + Math.sin(time * 3) * 0.05);
  }
}
