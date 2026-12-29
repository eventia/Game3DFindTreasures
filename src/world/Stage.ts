import * as THREE from 'three';
import { createTreasure } from '../models/treasures';
import type { QualityLevel } from '../core/AutoQuality';
import { createCity, type Cullable } from './CityView';

const SUN = new THREE.Vector3(55, 85, 50);

/** 렌더러, 하늘, 빛, 도시를 묶은 3D 무대. */
export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  private readonly sun = new THREE.DirectionalLight('#fff1d6', 2.7);
  private readonly shadowTexel: number;
  private readonly cullables: Cullable[];
  private readonly fullRatio: number;
  private reach = 1;
  private readonly sky = new THREE.HemisphereLight();
  private readonly windows: THREE.MeshLambertMaterial;
  private readonly day = skyTexture(['#5fa8dc', '#bfe0ee', '#f3ead2']);
  private readonly night = skyTexture(['#0b1230', '#1d2a55', '#4a4a72']);
  private preview: { scene: THREE.Scene; camera: THREE.PerspectiveCamera; model: THREE.Group } | null = null;

  constructor(canvas: HTMLCanvasElement, mobile: boolean) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.fullRatio = Math.min(window.devicePixelRatio, mobile ? 1.5 : 2);
    this.renderer.setPixelRatio(this.fullRatio);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene.fog = new THREE.Fog('#cfe3e8', mobile ? 110 : 160, mobile ? 720 : 950);
    this.scene.add(this.sky);
    const reach = mobile ? 40 : 80;
    const size = mobile ? 1024 : 2048;
    this.shadowTexel = (reach * 2) / size;
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(size, size);
    const c = this.sun.shadow.camera;
    c.left = c.bottom = -reach;
    c.right = c.top = reach;
    c.near = 1;
    c.far = 260;
    this.sun.shadow.normalBias = 0.12;
    const city = createCity(mobile ? 190 : 320);
    this.cullables = city.cullables;
    this.windows = city.windows;
    this.setNight(false);
    this.scene.add(this.sun, this.sun.target, city.root);
  }

  /** 엔딩의 야경과 평소의 낮을 바꾼다. */
  setNight(on: boolean): void {
    this.scene.background = on ? this.night : this.day;
    this.scene.fog!.color.set(on ? '#2a335c' : '#cfe3e8');
    this.sky.color.set(on ? '#8fa3e0' : '#dcecff');
    this.sky.groundColor.set(on ? '#3a3a5c' : '#b7a98c');
    this.sky.intensity = on ? 0.75 : 1.7;
    this.sun.color.set(on ? '#a9b9ff' : '#fff1d6');
    this.sun.intensity = on ? 0.5 : 2.7;
    this.windows.emissiveIntensity = on ? 1 : 0;
  }

  /** 느린 기기에서 그림자, 해상도, 보이는 거리를 차례로 낮춘다. */
  setQuality(level: QualityLevel, camera: THREE.PerspectiveCamera): void {
    this.sun.castShadow = level === 2;
    this.renderer.setPixelRatio(level === 0 ? Math.min(1, this.fullRatio) : this.fullRatio);
    this.reach = level === 0 ? 0.55 : 1;
    this.resize(camera);
  }

  resize(camera: THREE.PerspectiveCamera): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  /** 그림자가 플레이어를 따라가게 한다. 격자에 맞춰 움직여 가장자리가 떨리지 않는다. */
  focus(x: number, z: number): void {
    const step = this.shadowTexel * 16;
    const sx = Math.round(x / step) * step;
    const sz = Math.round(z / step) * step;
    this.sun.target.position.set(sx, 0, sz);
    this.sun.position.set(sx + SUN.x, SUN.y, sz + SUN.z);
  }

  render(camera: THREE.Camera): void {
    // 멀리 있는 나무와 건물 묶음은 그리지 않는다.
    for (const c of this.cullables) c.object.visible = c.center.distanceTo(camera.position) - c.radius < c.far * this.reach;
    this.renderer.render(this.scene, camera);
  }

  /** 도감에 쓰는 작은 그림. silhouette이면 검은 윤곽만 그린다. */
  renderThumbnail(target: HTMLCanvasElement, id: string, silhouette: boolean): void {
    this.openPreview(id);
    const { scene } = this.preview!;
    if (silhouette) scene.overrideMaterial = new THREE.MeshBasicMaterial({ color: '#141c31', side: THREE.DoubleSide });
    this.renderPreview(target, 0.45);
    this.closePreview();
  }

  openPreview(id: string): void {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#2b3752');
    scene.add(new THREE.HemisphereLight('#ffffff', '#b9a98a', 2));
    const light = new THREE.DirectionalLight('#fff4dc', 2.4);
    light.position.set(2, 3, 4);
    const model = createTreasure(id);
    const box = new THREE.Box3().setFromObject(model);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    model.position.y = -center.y;
    scene.add(light, model);
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 20);
    camera.position.set(0, 0.95, Math.max(size.x * 1.25, size.y, size.z) * 1.9 + 0.7);
    camera.lookAt(0, 0, 0);
    this.preview = { scene, camera, model };
  }

  closePreview(): void {
    this.preview?.model.traverse((o) => {
      if (o instanceof THREE.Mesh) o.geometry.dispose();
    });
    this.preview = null;
  }

  /** 같은 렌더러로 모형을 그린 뒤 카드의 2D 캔버스에 옮긴다. */
  renderPreview(target: HTMLCanvasElement, angle: number): void {
    const context = target.getContext('2d');
    if (!this.preview || !context) return;
    const { scene, camera, model } = this.preview;
    const canvas = this.renderer.domElement;
    const ratio = this.renderer.getPixelRatio();
    const aspect = target.width / target.height;
    const h = Math.min(target.height, canvas.height, canvas.width / aspect);
    const w = h * aspect;
    model.rotation.y = angle;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    this.renderer.setViewport(0, 0, w / ratio, h / ratio);
    this.renderer.setScissor(0, 0, w / ratio, h / ratio);
    this.renderer.setScissorTest(true);
    this.renderer.render(scene, camera);
    this.renderer.setScissorTest(false);
    this.renderer.setViewport(0, 0, canvas.width / ratio, canvas.height / ratio);
    context.drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, target.width, target.height);
  }
}

/** 위에서 아래로 이어지는 하늘색. */
function skyTexture([high, middle, low]: readonly [string, string, string]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 512;
  const g = canvas.getContext('2d')!;
  const gradient = g.createLinearGradient(0, 0, 0, 512);
  gradient.addColorStop(0, high);
  gradient.addColorStop(0.55, middle);
  gradient.addColorStop(1, low);
  g.fillStyle = gradient;
  g.fillRect(0, 0, 4, 512);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
