import { LANDMARKS } from '../data/landmarks';
import { TREASURES } from '../data/treasures';
import type { Stage } from '../world/Stage';
import { element } from './Hud';

export type BookTab = 'treasures' | 'landmarks';

/** 도감. 못 찾은 국보는 실루엣과 신호 번호만 보여준다. */
export class BookView {
  private tab: BookTab = 'treasures';
  private found: ReadonlySet<string> = new Set();
  private visited: ReadonlySet<string> = new Set();
  /** 이미 그린 그림. 모형을 매번 다시 만들지 않는다. */
  private readonly pictures = new Map<string, HTMLCanvasElement>();

  constructor(private readonly stage: Stage, private readonly openTreasure: (id: string) => void) {
    for (const tab of ['treasures', 'landmarks'] as const)
      element(`tab-${tab}`).addEventListener('click', () => {
        this.tab = tab;
        this.draw();
      });
  }

  open(found: ReadonlySet<string>, visited: ReadonlySet<string>): void {
    this.found = found;
    this.visited = visited;
    this.draw();
  }

  private picture(id: string, silhouette: boolean): HTMLCanvasElement {
    const key = `${id}:${silhouette}`;
    let canvas = this.pictures.get(key);
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.width = canvas.height = 200;
      this.stage.renderThumbnail(canvas, id, silhouette);
      this.pictures.set(key, canvas);
    }
    return canvas;
  }

  private draw(): void {
    for (const tab of ['treasures', 'landmarks'] as const) element(`tab-${tab}`).setAttribute('aria-pressed', String(tab === this.tab));
    element('tab-treasures').textContent = `국보 ${this.found.size} / ${TREASURES.length}`;
    element('tab-landmarks').textContent = `명소 ${this.visited.size} / ${LANDMARKS.length}`;
    const text = (tag: string, value: string) => {
      const node = document.createElement(tag);
      node.textContent = value;
      return node;
    };
    const items =
      this.tab === 'treasures'
        ? TREASURES.map((t) => {
            const seen = this.found.has(t.id);
            const item = document.createElement('button');
            item.type = 'button';
            item.className = 'book-item';
            item.dataset.treasure = t.id;
            item.disabled = !seen;
            item.append(this.picture(t.id, !seen), text('b', seen ? t.name : `신호 ${String(t.signal).padStart(2, '0')}`), text('small', seen ? t.era : '아직 찾지 못했습니다'));
            item.addEventListener('click', () => this.openTreasure(t.id));
            return item;
          })
        : LANDMARKS.map((l) => {
            const seen = this.visited.has(l.id);
            const item = document.createElement('div');
            item.className = seen ? 'book-place seen' : 'book-place';
            item.append(text('b', seen ? `✓ ${l.name}` : l.name), text('p', seen ? l.description : '직접 찾아가 보세요'));
            if (seen) {
              const link = document.createElement('a');
              link.href = l.sourceUrl;
              link.target = '_blank';
              link.rel = 'noopener';
              link.textContent = '자료 보기';
              item.append(link);
            }
            return item;
          });
    const list = element('book-list');
    list.dataset.tab = this.tab;
    list.replaceChildren(...items);
    list.scrollTop = 0;
  }
}
