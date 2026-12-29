import { LANDMARKS } from '../data/landmarks';
import { STATIONS } from '../data/stations';
import { MUSEUM } from '../world/sites';
import { PALACE, RESERVED, ROADS, STREAM } from '../world/layout';
import { groundAt, shoreDistance } from '../world/terrain';
import { element } from './Hud';

/** 지도에 담는 범위(m). 갈 수 있는 곳보다 조금 넓다. */
const VIEW = { x0: -560, x1: 560, z0: -432, z1: 438 } as const;
const PIXEL = 2;

const left = (x: number) => `${((x - VIEW.x0) / (VIEW.x1 - VIEW.x0)) * 100}%`;
const top = (z: number) => `${((z - VIEW.z0) / (VIEW.z1 - VIEW.z0)) * 100}%`;

export type MapState = { x: number; z: number; yaw: number; visited: ReadonlySet<string>; stations: ReadonlySet<string> };

/** 지도 화면. 국보 위치는 표시하지 않는다. */
export class MapView {
  private readonly pins = element('map-pins');
  private readonly list = element('station-list');
  private drawn = false;

  constructor(private readonly travel: (stationId: string) => void) {}

  open(state: MapState): void {
    if (!this.drawn) {
      this.drawn = true;
      drawMap(element<HTMLCanvasElement>('map-canvas'));
    }
    const pins: HTMLElement[] = [];
    const pin = (tag: string, className: string, x: number, z: number, text: string) => {
      const node = document.createElement(tag);
      node.className = `pin ${className}`;
      node.style.left = left(x);
      node.style.top = top(z);
      node.textContent = text;
      pins.push(node);
      return node;
    };
    for (const l of LANDMARKS) {
      const seen = state.visited.has(l.id);
      pin('span', seen ? 'place seen' : 'place', l.x, l.z, seen ? `✓ ${l.short}` : l.short);
    }
    pin('span', 'place museum', MUSEUM.x, MUSEUM.z, '박물관');
    const rows = STATIONS.map((s) => {
      const open = state.stations.has(s.id);
      const marker = pin('button', 'station', s.x, s.z, 'M') as HTMLButtonElement;
      const row = document.createElement('button');
      row.dataset.station = s.id;
      row.textContent = open ? s.name : `${s.name} · 미방문`;
      marker.setAttribute('aria-label', row.textContent);
      for (const b of [marker, row]) {
        b.type = 'button';
        b.disabled = !open;
        b.addEventListener('click', () => this.travel(s.id));
      }
      return row;
    });
    const me = pin('span', 'me', state.x, state.z, '');
    // 화살표 그림은 위(북쪽)를 보고 있다. yaw 0은 남쪽이다.
    me.style.rotate = `${180 - (state.yaw * 180) / Math.PI}deg`;
    me.setAttribute('aria-label', '현재 위치');
    this.pins.replaceChildren(...pins);
    this.list.replaceChildren(...rows);
    element('map-count').textContent = `명소 ${state.visited.size} / ${LANDMARKS.length}`;
  }
}

function drawMap(canvas: HTMLCanvasElement): void {
  const w = (canvas.width = (VIEW.x1 - VIEW.x0) / PIXEL);
  const h = (canvas.height = (VIEW.z1 - VIEW.z0) / PIXEL);
  const g = canvas.getContext('2d')!;
  const image = g.createImageData(w, h);
  const paint = (i: number, r: number, gr: number, b: number) => image.data.set([r, gr, b, 255], i * 4);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const x = VIEW.x0 + (i + 0.5) * PIXEL;
      const z = VIEW.z0 + (j + 0.5) * PIXEL;
      const k = j * w + i;
      const shore = shoreDistance(x, z);
      if (shore < 0) {
        paint(k, 96, 164, 196);
        continue;
      }
      const height = groundAt(x, z);
      const park = shore < 19 || RESERVED.some((r) => Math.hypot(x - r.x, z - r.z) < r.r);
      if (height > 0.5) paint(k, 150 - height * 1.1, 186 - height * 0.9, 122 - height * 0.6);
      else if (park) paint(k, 182, 208, 152);
      else paint(k, 233, 223, 200);
    }
  }
  g.putImageData(image, 0, 0);
  g.scale(1 / PIXEL, 1 / PIXEL);
  g.translate(-VIEW.x0, -VIEW.z0);
  g.fillStyle = '#d8c48f';
  g.fillRect(PALACE.x - 56, PALACE.z - 86, 112, 86);
  g.lineCap = g.lineJoin = 'round';
  for (const [color, extra] of [['#c9b991', 3], ['#fffaf0', -1]] as const) {
    g.strokeStyle = color;
    for (const r of ROADS) {
      g.lineWidth = r.width + extra;
      g.beginPath();
      r.path.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z)));
      g.stroke();
    }
  }
  g.strokeStyle = '#60a4c4';
  g.lineWidth = 8;
  g.lineCap = 'butt';
  g.beginPath();
  g.moveTo(STREAM.x0, STREAM.z);
  g.lineTo(STREAM.x1, STREAM.z);
  g.stroke();
}
