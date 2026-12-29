import { BAG_CAPACITY, type Progress } from './GameState';
import type { QualitySetting } from './AutoQuality';
import type { HintLevel } from './Hints';

const SAVE_KEY = 'find-treasures:save';
const SETTINGS_KEY = 'find-treasures:settings';

export type SaveData = Progress & {
  version: 1;
  seed: number;
  player: { x: number; z: number; yaw: number };
  landmarks: string[];
  stations: string[];
  hints: Record<string, HintLevel>;
};

export type Settings = { volume: number; sensitivity: number; quality: QualitySetting; music: boolean; calm: boolean };
export const DEFAULT_SETTINGS: Settings = {
  volume: 0.6,
  sensitivity: 1,
  quality: 'auto',
  music: true,
  // 기기에서 움직임 줄이기를 켜 두었으면 그대로 따른다.
  calm: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
};

export type KeyValueStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isStringList = (v: unknown): v is string[] => Array.isArray(v) && v.every((s) => typeof s === 'string');

/** 저장된 글자를 검사해서 되살린다. 조금이라도 이상하면 null을 돌려줘 새 게임으로 시작하게 한다. */
export function parseSave(text: string | null, treasureIds: readonly string[]): SaveData | null {
  if (text === null) return null;
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isRecord(data) || data.version !== 1) return null;
  const { seed, player, bag, returned, landmarks, lockedId, playSeconds, hints } = data;
  const stations = data.stations ?? []; // 지하철이 생기기 전의 저장에는 없다
  if (!isNumber(seed) || !isNumber(playSeconds) || playSeconds < 0) return null;
  if (!isRecord(player) || !isNumber(player.x) || !isNumber(player.z) || !isNumber(player.yaw)) return null;
  if (!isStringList(bag) || !isStringList(returned) || !isStringList(landmarks) || !isStringList(stations)) return null;
  const held = [...bag, ...returned];
  if (bag.length > BAG_CAPACITY || new Set(held).size !== held.length) return null;
  if (!held.every((id) => treasureIds.includes(id))) return null;
  if (lockedId !== null && (typeof lockedId !== 'string' || !treasureIds.includes(lockedId) || held.includes(lockedId))) return null;
  if (!isRecord(hints)) return null;
  const levels: Record<string, HintLevel> = {};
  for (const [id, level] of Object.entries(hints)) {
    if (!treasureIds.includes(id) || (level !== 0 && level !== 1 && level !== 2)) return null;
    levels[id] = level;
  }
  return {
    version: 1, seed, playSeconds, bag, returned, landmarks, stations, lockedId, hints: levels,
    player: { x: player.x, z: player.z, yaw: player.yaw },
  };
}

function browserStore(): KeyValueStore | null {
  try {
    return window.localStorage;
  } catch {
    return null; // 저장을 막은 브라우저
  }
}

/** 저장소를 못 쓰는 브라우저에서도 게임이 멈추지 않게 모든 실패를 삼킨다. */
export class SaveStore {
  constructor(
    private readonly treasureIds: readonly string[],
    private readonly store: KeyValueStore | null = browserStore(),
  ) {}

  private read(key: string): string | null {
    try {
      return this.store?.getItem(key) ?? null;
    } catch {
      return null;
    }
  }

  private write(key: string, value: unknown): boolean {
    try {
      if (!this.store) return false;
      this.store.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  load(): SaveData | null {
    return parseSave(this.read(SAVE_KEY), this.treasureIds);
  }

  save(data: SaveData): boolean {
    return this.write(SAVE_KEY, data);
  }

  loadSettings(): Settings {
    try {
      const data: unknown = JSON.parse(this.read(SETTINGS_KEY) ?? 'null');
      if (!isRecord(data)) return { ...DEFAULT_SETTINGS };
      const pick = (v: unknown, min: number, max: number, fallback: number) =>
        isNumber(v) ? Math.max(min, Math.min(max, v)) : fallback;
      return {
        volume: pick(data.volume, 0, 1, DEFAULT_SETTINGS.volume),
        sensitivity: pick(data.sensitivity, 0.3, 2, DEFAULT_SETTINGS.sensitivity),
        quality: data.quality === 'high' || data.quality === 'low' ? data.quality : 'auto',
        music: typeof data.music === 'boolean' ? data.music : DEFAULT_SETTINGS.music,
        calm: typeof data.calm === 'boolean' ? data.calm : DEFAULT_SETTINGS.calm,
      };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  saveSettings(settings: Settings): void {
    this.write(SETTINGS_KEY, settings);
  }
}
