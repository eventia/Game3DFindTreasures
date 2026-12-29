export type ScreenName = 'title' | 'explore' | 'card' | 'pause' | 'complete' | 'map' | 'book' | 'intro' | 'credits';

const ALLOWED: Record<ScreenName, readonly ScreenName[]> = {
  title: ['explore', 'intro', 'pause', 'credits'],
  intro: ['explore'],
  credits: ['title'],
  explore: ['card', 'pause', 'complete', 'map', 'book'],
  card: ['explore', 'book'],
  pause: ['explore', 'title', 'book', 'map'],
  complete: ['explore', 'title'],
  map: ['explore', 'book'],
  book: ['explore', 'card', 'map'],
};

/** 화면 상태 전환. 허용되지 않은 전환은 무시한다. */
export class Screens {
  private name: ScreenName = 'title';
  private listeners: ((next: ScreenName, previous: ScreenName) => void)[] = [];

  get current(): ScreenName {
    return this.name;
  }

  onChange(listener: (next: ScreenName, previous: ScreenName) => void): void {
    this.listeners.push(listener);
  }

  go(next: ScreenName): boolean {
    if (!ALLOWED[this.name].includes(next)) return false;
    const previous = this.name;
    this.name = next;
    for (const listener of this.listeners) listener(next, previous);
    return true;
  }
}
