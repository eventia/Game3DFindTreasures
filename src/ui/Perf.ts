import type * as THREE from 'three';
import { element } from './Hud';

/** 일시정지 메뉴에서 켜거나 주소에 ?perf를 붙이면 나오는 성능 표시. 휴대폰 측정(T-208)에 쓴다. */
export class Perf {
  private readonly box = element('perf');
  private frames: number[] = [];
  private since = 0;
  private readonly loaded = Math.round(performance.now());

  constructor(private readonly renderer: THREE.WebGLRenderer) {}

  show(visible: boolean): void {
    this.box.hidden = !visible;
    this.box.textContent = 'fps 측정 중';
    this.frames = [];
    this.since = 0;
  }

  update(frameSeconds: number): void {
    if (this.box.hidden) return;
    this.frames.push(frameSeconds);
    this.since += frameSeconds;
    if (this.since < 1) return;
    const sorted = [...this.frames].sort((a, b) => b - a);
    const slow = sorted[Math.floor(sorted.length * 0.05)]!;
    const { calls, triangles } = this.renderer.info.render;
    this.box.textContent = [
      `fps ${Math.round(this.frames.length / this.since)}  (느린 5%: ${Math.round(1 / slow)})`,
      `그리기 호출 ${calls}`,
      `삼각형 ${triangles.toLocaleString()}`,
      `픽셀 비율 ${this.renderer.getPixelRatio()}`,
      `시작까지 ${this.loaded} ms`,
    ].join('\n');
    this.frames = [];
    this.since = 0;
  }
}
