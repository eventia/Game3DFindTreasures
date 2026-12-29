import * as THREE from 'three';

type Chunk = { position: number[]; normal: number[]; color: number[] };

/**
 * 많은 도형을 색이 있는 하나의 메시로 합친다. 그리기 호출을 줄이는 핵심이다.
 * cell을 주면 그 크기의 구역마다 나눠서, 화면 밖 구역은 그리지 않게 한다.
 */
export class Builder {
  private readonly chunks = new Map<string, Chunk>();
  private static readonly color = new THREE.Color();

  constructor(private readonly cell = 0) {}

  add(geometry: THREE.BufferGeometry, color: THREE.ColorRepresentation, matrix: THREE.Matrix4): void {
    const flat = (geometry.index ? geometry.toNonIndexed() : geometry.clone()).applyMatrix4(matrix);
    flat.computeVertexNormals(); // 정점을 공유하지 않으므로 면마다 평평한 음영이 된다.
    const chunk = this.chunkFor(matrix.elements);
    const p = flat.getAttribute('position').array;
    const n = flat.getAttribute('normal').array;
    const c = Builder.color.set(color);
    for (let i = 0; i < p.length; i += 3) {
      chunk.position.push(p[i]!, p[i + 1]!, p[i + 2]!);
      chunk.normal.push(n[i]!, n[i + 1]!, n[i + 2]!);
      chunk.color.push(c.r, c.g, c.b);
    }
    flat.dispose();
    geometry.dispose();
  }

  /** 다른 Builder에 만들어 둔 모양을 그대로 찍는다. 나무처럼 많은 것을 빠르게 놓을 때 쓴다. */
  stamp(template: Builder, matrix: THREE.Matrix4): void {
    const e = matrix.elements;
    const chunk = this.chunkFor(e);
    // 크기가 모든 방향으로 같다고 보고 법선은 회전만 한다.
    const scale = Math.hypot(e[0]!, e[1]!, e[2]!);
    for (const from of template.chunks.values()) {
      const { position: p, normal: n } = from;
      for (let i = 0; i < p.length; i += 3) {
        const [x, y, z] = [p[i]!, p[i + 1]!, p[i + 2]!];
        const [u, v, w] = [n[i]! / scale, n[i + 1]! / scale, n[i + 2]! / scale];
        chunk.position.push(
          e[0]! * x + e[4]! * y + e[8]! * z + e[12]!,
          e[1]! * x + e[5]! * y + e[9]! * z + e[13]!,
          e[2]! * x + e[6]! * y + e[10]! * z + e[14]!,
        );
        chunk.normal.push(e[0]! * u + e[4]! * v + e[8]! * w, e[1]! * u + e[5]! * v + e[9]! * w, e[2]! * u + e[6]! * v + e[10]! * w);
        chunk.color.push(from.color[i]!, from.color[i + 1]!, from.color[i + 2]!);
      }
    }
  }

  private chunkFor(e: readonly number[]): Chunk {
    const key = this.cell ? `${Math.floor(e[12]! / this.cell)},${Math.floor(e[14]! / this.cell)}` : '';
    let chunk = this.chunks.get(key);
    if (!chunk) this.chunks.set(key, (chunk = { position: [], normal: [], color: [] }));
    return chunk;
  }

  /** 면의 방향에 따라 색에 명암을 넣는다. 빛 계산을 하지 않는 실내 재질과 함께 쓴다. */
  bakeShade(): this {
    for (const { normal: n, color: c } of this.chunks.values())
      for (let i = 0; i < c.length; i += 3) {
        const shade = 0.8 + 0.14 * n[i + 1]! + 0.1 * Math.abs(n[i + 2]!);
        for (let k = 0; k < 3; k++) c[i + k]! *= shade;
      }
    return this;
  }

  build(material: THREE.Material = SOLID): THREE.Group {
    const group = new THREE.Group();
    for (const chunk of this.chunks.values()) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(chunk.position, 3));
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(chunk.normal, 3));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(chunk.color, 3));
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
    return group;
  }
}

export const SOLID = new THREE.MeshLambertMaterial({ vertexColors: true });
/** 실내용. 바깥 햇빛의 영향을 받지 않고 bakeShade로 넣은 명암만 쓴다. */
export const INDOOR = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
export const SOLID_DOUBLE = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });

/** 나무용. 카메라와 플레이어 사이에 들어온 잎을 점점이 비워 시야를 막지 않게 한다. */
export const FOLIAGE = new THREE.MeshLambertMaterial({ vertexColors: true });
FOLIAGE.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <clipping_planes_fragment>',
    `#include <clipping_planes_fragment>
    float dither = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
    if (smoothstep(3.6, 5.4, vViewPosition.z) <= dither) discard;`,
  );
};

type Vec3 = readonly [number, number, number];

/** Builder 위에서 위치를 겹쳐 쓰며 도형을 쌓는 붓. y는 도형의 바닥 높이다. */
export class Brush {
  constructor(
    private readonly builder: Builder,
    private readonly matrix = new THREE.Matrix4(),
  ) {}

  at(x: number, y: number, z: number, rotation: Vec3 = [0, 0, 0], scale: Vec3 = [1, 1, 1]): Brush {
    const local = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),
      new THREE.Vector3(...scale),
    );
    return new Brush(this.builder, this.matrix.clone().multiply(local));
  }

  shape(geometry: THREE.BufferGeometry, color: THREE.ColorRepresentation): this {
    this.builder.add(geometry, color, this.matrix);
    return this;
  }

  box(w: number, h: number, d: number, color: string, x = 0, y = 0, z = 0): this {
    this.at(x, y + h / 2, z).shape(new THREE.BoxGeometry(w, h, d), color);
    return this;
  }

  cylinder(top: number, bottom: number, h: number, color: string, x = 0, y = 0, z = 0, sides = 10): this {
    this.at(x, y + h / 2, z).shape(new THREE.CylinderGeometry(top, bottom, h, sides), color);
    return this;
  }

  ball(r: number, color: string, x = 0, y = 0, z = 0, detail = 1): this {
    this.at(x, y, z).shape(new THREE.IcosahedronGeometry(r, detail), color);
    return this;
  }

  lathe(points: readonly (readonly [number, number])[], color: string, sides = 20): this {
    return this.shape(new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), sides), color);
  }
}
