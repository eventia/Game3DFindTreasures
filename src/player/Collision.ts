export type Collider =
  | { kind: 'box'; x: number; z: number; hw: number; hd: number; h: number }
  | { kind: 'circle'; x: number; z: number; r: number; h: number };

export type Bounds = { minX: number; maxX: number; minZ: number; maxZ: number };

const CELL = 32;
/** 한 칸에서 닿을 수 있는 장애물을 놓치지 않도록 두는 여유. */
const CELL_MARGIN = 1;

/** 위에서 내려다본 2D 충돌. 플레이어는 원, 장애물은 사각형과 원이다. */
export class CollisionWorld {
  private readonly cells = new Map<string, Collider[]>();

  constructor(
    colliders: readonly Collider[],
    readonly bounds: Bounds,
  ) {
    for (const c of colliders) {
      const ex = (c.kind === 'box' ? c.hw : c.r) + CELL_MARGIN;
      const ez = (c.kind === 'box' ? c.hd : c.r) + CELL_MARGIN;
      for (let i = Math.floor((c.x - ex) / CELL); i <= Math.floor((c.x + ex) / CELL); i++) {
        for (let j = Math.floor((c.z - ez) / CELL); j <= Math.floor((c.z + ez) / CELL); j++) {
          const key = `${i},${j}`;
          const cell = this.cells.get(key);
          if (cell) cell.push(c);
          else this.cells.set(key, [c]);
        }
      }
    }
  }

  private near(x: number, z: number): readonly Collider[] {
    return this.cells.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? [];
  }

  /** 겹친 만큼 밀어낸 위치. 벽을 따라 미끄러지는 움직임이 여기서 나온다. */
  resolve(x: number, z: number, radius: number): { x: number; z: number } {
    for (let pass = 0; pass < 4; pass++) {
      let moved = false;
      for (const c of this.near(x, z)) {
        const dx = x - c.x;
        const dz = z - c.z;
        if (c.kind === 'circle') {
          const reach = c.r + radius;
          const distance = Math.hypot(dx, dz);
          if (distance >= reach) continue;
          const nx = distance > 1e-6 ? dx / distance : 1;
          const nz = distance > 1e-6 ? dz / distance : 0;
          x = c.x + nx * reach;
          z = c.z + nz * reach;
          moved = true;
          continue;
        }
        const px = Math.max(-c.hw, Math.min(c.hw, dx));
        const pz = Math.max(-c.hd, Math.min(c.hd, dz));
        const ox = dx - px;
        const oz = dz - pz;
        const distance = Math.hypot(ox, oz);
        if (distance >= radius) continue;
        if (distance > 1e-6) {
          x = c.x + px + (ox / distance) * radius;
          z = c.z + pz + (oz / distance) * radius;
        } else if (c.hw - Math.abs(dx) < c.hd - Math.abs(dz)) {
          x = c.x + (dx < 0 ? -1 : 1) * (c.hw + radius);
        } else {
          z = c.z + (dz < 0 ? -1 : 1) * (c.hd + radius);
        }
        moved = true;
      }
      if (!moved) break;
    }
    const b = this.bounds;
    return { x: Math.max(b.minX, Math.min(b.maxX, x)), z: Math.max(b.minZ, Math.min(b.maxZ, z)) };
  }

  /** 이 자리에 설 수 없으면 true. */
  blocked(x: number, z: number, radius: number, aboveHeight = 0): boolean {
    return this.near(x, z).some((c) => {
      if (c.h <= aboveHeight) return false;
      if (c.kind === 'circle') return Math.hypot(x - c.x, z - c.z) < c.r + radius - 1e-3;
      const ox = Math.max(0, Math.abs(x - c.x) - c.hw);
      const oz = Math.max(0, Math.abs(z - c.z) - c.hd);
      return Math.hypot(ox, oz) < radius - 1e-3;
    });
  }

  /** from에서 to로 갈 때 장애물에 막히기 직전까지의 비율(0~1). 카메라가 벽에 들어가지 않게 한다. */
  clearFraction(
    from: { x: number; y: number; z: number },
    to: { x: number; y: number; z: number },
    radius: number,
  ): number {
    const length = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
    const steps = Math.max(1, Math.ceil(length / 0.15));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const y = from.y + (to.y - from.y) * t;
      if (this.blocked(from.x + (to.x - from.x) * t, from.z + (to.z - from.z) * t, radius, y - radius)) {
        return (i - 1) / steps;
      }
    }
    return 1;
  }
}
