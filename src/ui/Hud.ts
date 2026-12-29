import { LEVEL_NAMES, type DetectorLevel } from '../core/Detector';

export function element<T extends HTMLElement = HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`화면 요소가 없습니다: ${id}`);
  return found as T;
}

/** 값이 바뀔 때만 DOM을 고친다. */
function setText(target: HTMLElement, text: string): void {
  if (target.textContent !== text) target.textContent = text;
}

const TOAST_SECONDS = 4;

export class Hud {
  private readonly root = element('hud');
  private readonly placeName = element('place-name');
  private readonly goal = element('goal');
  private readonly places = element('count-places');
  private readonly returned = element('count-returned');
  private readonly bag = element('count-bag');
  private readonly toastBox = element('toast');
  private readonly promptBox = element('prompt');
  private readonly promptText = element('prompt-text');
  private readonly detector = element('detector');
  private readonly signal = element('signal');
  private readonly distance = element('distance');
  private readonly level = element('level');
  private readonly useButton = element('use-button');
  private readonly hintButton = element('hint-button');
  private toastLeft = 0;

  show(visible: boolean): void {
    this.root.hidden = !visible;
  }

  setPlace(name: string, goal: string): void {
    setText(this.placeName, name);
    setText(this.goal, goal);
  }

  setHintOffer(visible: boolean): void {
    if (this.hintButton.hidden === visible) this.hintButton.hidden = !visible;
  }

  setCounts(returned: string, places: string, bag: string): void {
    setText(this.places, places);
    setText(this.returned, returned);
    setText(this.bag, bag);
  }

  /** 가리키는 곳의 이름과 거리. distance가 null이면 가리킬 곳이 없다. */
  setDetector(title: string, distance: number | null, level: DetectorLevel): void {
    this.detector.dataset.level = String(level);
    this.detector.classList.toggle('idle', distance === null);
    setText(this.signal, title);
    setText(this.distance, distance === null ? '-' : String(Math.round(distance)));
    setText(this.level, distance === null ? '모두 반환했습니다' : LEVEL_NAMES[level]);
  }

  /** null이면 감춘다. label은 터치 버튼에 쓰는 짧은 말이다. */
  setPrompt(prompt: { text: string; label: string; ready: boolean } | null): void {
    this.promptBox.classList.toggle('show', prompt !== null);
    this.useButton.classList.toggle('ready', prompt?.ready ?? false);
    setText(this.useButton, prompt?.label ?? '줍기');
    if (prompt) setText(this.promptText, prompt.text);
  }

  toast(title: string, body: string, seconds = TOAST_SECONDS): void {
    const heading = document.createElement('b');
    heading.textContent = title;
    this.toastBox.replaceChildren(heading, body);
    this.toastBox.classList.add('show');
    this.toastLeft = seconds;
  }

  update(dt: number): void {
    if (this.toastLeft <= 0) return;
    this.toastLeft -= dt;
    if (this.toastLeft <= 0) this.toastBox.classList.remove('show');
  }
}
