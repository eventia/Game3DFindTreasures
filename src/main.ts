import type * as THREE from 'three';
import './ui/style.css';
import { Sound } from './audio/Sound';
import { distanceBetween, levelFor, type DetectorLevel } from './core/Detector';
import { FixedStep } from './core/FixedStep';
import { BAG_CAPACITY, GameState, type PlacedTreasure } from './core/GameState';
import { directionName, Hints } from './core/Hints';
import { chooseSpots, type ChosenSpot } from './core/Placement';
import { SaveStore, type SaveData } from './core/Save';
import { Screens, type ScreenName } from './core/Screens';
import { LANDMARKS, START } from './data/landmarks';
import { exitOf, HOME_STATION, STATION_RANGE, STATIONS } from './data/stations';
import { TREASURES } from './data/treasures';
import { Input } from './input/Input';
import { Detective } from './models/Detective';
import { CollisionWorld } from './player/Collision';
import { FollowCamera } from './player/FollowCamera';
import { Player } from './player/Player';
import { SafeSpot } from './player/SafeSpot';
import { AutoQuality, type QualitySetting } from './core/AutoQuality';
import { BookView } from './ui/BookView';
import { element, Hud } from './ui/Hud';
import { MapView } from './ui/MapView';
import { Perf } from './ui/Perf';
import { areaName, BOUNDS, COLLIDERS, heightAt } from './world/layout';
import { Fountain } from './world/Fountain';
import { IntroView } from './world/IntroView';
import { MuseumView } from './world/MuseumView';
import { Particles } from './world/Particles';
import { CASE_RANGE, CASES, MUSEUM_DESK } from './world/sites';
import { Stage } from './world/Stage';
import { TreasureView } from './world/TreasureView';
import { WalkersView } from './world/WalkersView';
import { createWalks } from './world/walks';

const LEVEL_COLORS: Record<DetectorLevel, string> = {
  1: '#6db7ff', 2: '#66d9a0', 3: '#ffe066', 4: '#ff9f45', 5: '#ff5a4d',
};
const DETECTOR_REFRESH = 0.2;
const HELP_SECONDS = 25;
const CONFIRM_SECONDS = 4;
const TALK_RANGE = 3.4;
const FESTIVE = ['#f5c856', '#e2574c', '#66d9a0', '#6db7ff', '#f3a6c8', '#ffffff'];

type ReturnPlace = { id: string; distance: number };

const signalName = (signal: number) => `신호 ${String(signal).padStart(2, '0')}`;

const query = new URLSearchParams(location.search);

class Game {
  readonly screens = new Screens();
  readonly input = new Input(element('stage'), element('stick'), element('knob'), element('run-button'));
  readonly sound = new Sound();
  readonly hud = new Hud();
  readonly stage = new Stage(element<HTMLCanvasElement>('view'), this.input.isTouch);
  readonly world = new CollisionWorld(COLLIDERS, BOUNDS);
  readonly detective = new Detective();
  readonly loop = new FixedStep();
  readonly store = new SaveStore(TREASURES.map((t) => t.id));
  readonly museum = new MuseumView(TREASURES.map((t) => t.id));
  readonly fountain = new Fountain();
  readonly walkers = new WalkersView(createWalks(this.world));
  readonly map = new MapView((id) => this.travel(id));
  readonly book = new BookView(this.stage, (id) => this.openCard(id, true));
  readonly intro = new IntroView();
  readonly confetti = new Particles(500, 0.13, 3.2, 1.6);
  readonly fireworks = new Particles(2400, 1.7, 5, 1.1);
  readonly perf = new Perf(this.stage.renderer);

  player = new Player(START, this.world, heightAt);
  camera = new FollowCamera(START.yaw, this.world, heightAt);
  safeSpot = new SafeSpot(this.world, heightAt, START);
  hints = new Hints();
  chosen: ChosenSpot[] = [];
  state = new GameState([]);
  views: TreasureView[] = [];

  private seed = 0;
  /** 시작했거나 이어서 하는 중일 때만 저장한다. 타이틀만 보고 나가면 이전 저장을 건드리지 않는다. */
  private playing = false;
  private visited = new Set<string>();
  private stations = new Set<string>();
  private quality: QualitySetting = 'auto';
  private calm = false;
  /** 타이틀에서 연 설정이면 닫을 때 타이틀로 돌아간다. */
  private settingsFromTitle = false;
  private cardFromBook = false;
  private untilFirework = 0;
  private autoQuality = new AutoQuality();
  private level: DetectorLevel = 1;
  private untilRefresh = 0;
  private edgeWarned = false;
  private time = 0;
  private cardAngle = 0;
  private cardDragging = false;
  private last = performance.now();
  private readonly cardModel = element<HTMLCanvasElement>('card-model');

  constructor() {
    document.body.classList.toggle('touch', this.input.isTouch);
    this.stage.scene.add(this.detective.root, this.museum.root, this.fountain.root, this.walkers.root, this.intro.root, this.confetti.points, this.fireworks.points);
    const settings = this.store.loadSettings();
    this.sound.volume = settings.volume;
    this.input.sensitivity = settings.sensitivity;
    this.quality = settings.quality;
    this.sound.music = settings.music;
    this.calm = settings.calm;
    document.body.classList.toggle('calm', this.calm);
    this.setUp(this.store.load());
    this.applyQuality();
    this.bind();
    this.resize();
    this.showScreen('title');
    this.stage.renderer.setAnimationLoop((now) => this.frame(now));
  }

  /** 저장이 있으면 되살리고, 없으면 새 게임을 준비한다. */
  private setUp(saved: SaveData | null): void {
    const fixed = query.get('seed');
    this.seed = saved?.seed ?? (fixed === null ? Math.floor(Math.random() * 2 ** 31) : Number(fixed));
    for (const view of this.views) this.stage.scene.remove(view.root);
    this.chosen = chooseSpots(TREASURES, this.seed);
    this.state = new GameState(
      this.chosen.map(({ treasure, spot }) => ({
        id: treasure.id,
        signal: treasure.signal,
        position: { x: spot.x, y: heightAt(spot.x, spot.z), z: spot.z },
      })),
      saved ?? undefined,
    );
    this.views = this.state.treasures.map((t) => new TreasureView(t));
    this.stage.scene.add(...this.views.map((v) => v.root));
    this.safeSpot = new SafeSpot(this.world, heightAt, START);
    const start = saved && this.safeSpot.isSafe(saved.player.x, saved.player.z) ? saved.player : START;
    this.player = new Player(start, this.world, heightAt);
    this.camera = new FollowCamera(start.yaw, this.world, heightAt);
    this.resize();
    this.hints = new Hints(saved?.hints);
    if (!saved) this.state.lockNearest(this.player);
    this.visited = new Set(saved?.landmarks);
    this.stations = new Set([HOME_STATION, ...(saved?.stations ?? [])]);
    this.level = 1;
    this.untilRefresh = 0;
  }

  private startNew(withStory: boolean): void {
    this.setUp(null);
    this.sound.start();
    if (withStory && this.screens.go('intro')) {
      this.intro.stop();
      this.nextShot();
      return;
    }
    this.beginPlay();
  }

  private beginPlay(): void {
    this.intro.stop();
    this.resume();
    this.save();
    this.hud.toast('학예사 한소율', '숫자가 줄어드는 쪽으로 걸어가 보세요. 문밖의 용산역도 기억해 두시고요!', 7);
  }

  private nextShot(): void {
    if (this.screens.current !== 'intro') return;
    if (!this.intro.next()) {
      this.beginPlay();
      return;
    }
    const { title, text, night } = this.intro.shot!;
    element('intro').classList.toggle('night', night);
    element('intro-title').textContent = title;
    element('intro-text').textContent = text;
  }

  private openBook(): void {
    if (this.settingsFromTitle || !this.screens.go('book')) return;
    this.book.open(new Set([...this.state.bag, ...this.state.returned]), this.visited);
  }

  private closeCard(): void {
    if (this.cardFromBook) this.screens.go('book');
    else this.resume();
  }

  private closePause(): void {
    if (this.settingsFromTitle) this.screens.go('title');
    else this.resume();
  }

  private save(): void {
    if (!this.playing) return;
    const { state, player } = this;
    this.store.save({
      version: 1,
      seed: this.seed,
      playSeconds: state.playSeconds,
      player: { x: player.x, z: player.z, yaw: player.yaw },
      bag: state.bag,
      returned: state.returned,
      lockedId: state.lockedId,
      landmarks: [...this.visited],
      stations: [...this.stations],
      hints: this.hints.toJSON(),
    });
  }

  /** 저장이 지워지는 버튼은 두 번 눌러야 동작한다. */
  private confirmTwice(id: string, needed: () => boolean, run: () => void): void {
    const button = element(id);
    const label = button.textContent;
    let timer: number | undefined;
    const restore = () => {
      clearTimeout(timer);
      timer = undefined;
      button.textContent = label;
    };
    button.addEventListener('click', () => {
      if (timer === undefined && needed()) {
        button.textContent = '진행 상황이 지워집니다. 한 번 더 누르세요';
        timer = window.setTimeout(restore, CONFIRM_SECONDS * 1000);
        return;
      }
      restore();
      run();
    });
    this.screens.onChange(restore);
  }

  private applyQuality(): void {
    const level = this.quality === 'high' ? 2 : this.quality === 'low' ? 0 : this.autoQuality.level;
    this.stage.setQuality(level, this.camera.camera);
  }

  private openMap(): void {
    if (this.settingsFromTitle || !this.screens.go('map')) return;
    const { x, z, yaw } = this.player;
    this.map.open({ x, z, yaw, visited: this.visited, stations: this.stations });
  }

  /** 가 본 역의 출구로 바로 이동한다. */
  private travel(id: string): void {
    const station = STATIONS.find((s) => s.id === id);
    if (!station || !this.stations.has(id) || this.screens.current !== 'map') return;
    const exit = exitOf(station);
    this.player.teleport(exit.x, exit.z);
    this.player.yaw = 0;
    this.camera.yaw = 0;
    this.untilRefresh = 0;
    this.sound.train();
    this.hud.toast(station.name, '지하철로 이동했습니다');
    this.resume();
    this.save();
  }

  private resize(): void {
    this.stage.resize(this.camera.camera);
  }

  private bind(): void {
    window.addEventListener('resize', () => this.resize());
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) return;
      if (this.screens.current === 'explore') this.screens.go('pause');
      this.save();
    });
    window.addEventListener('pagehide', () => this.save());
    this.screens.onChange((next) => this.showScreen(next));
    this.input.onPointerLost = () => this.screens.go('pause');
    this.input.onAction = (action) => {
      const screen = this.screens.current;
      if (action === 'interact') {
        if (screen === 'explore') this.interact();
        else if (screen === 'card') this.closeCard();
        else if (screen === 'intro') this.nextShot();
      } else if (action === 'signal' && screen === 'explore') {
        this.changeSignal();
      } else if (action === 'hint' && screen === 'explore') {
        this.takeHint();
      } else if (action === 'map') {
        if (screen === 'map') this.resume();
        else this.openMap();
      } else if (action === 'book') {
        if (screen === 'book') this.resume();
        else if (screen !== 'card') this.openBook();
      } else if (action === 'pause') {
        if (screen === 'explore') this.screens.go('pause');
        else if (screen === 'card') this.closeCard();
        else if (screen === 'map' || screen === 'book') this.resume();
        else if (screen === 'intro') this.beginPlay();
        else if (screen === 'credits') this.screens.go('title');
        else if (screen === 'pause') this.closePause();
      }
    };
    const click = (id: string, run: () => void) => element(id).addEventListener('click', run);
    const saved = this.store.load();
    if (saved) {
      element('continue-save-button').hidden = false;
      element('save-summary').textContent = `국보 ${saved.returned.length} / ${TREASURES.length}`;
      element('start-button').textContent = '새 게임';
      element('start-button').classList.remove('primary');
    }
    click('continue-save-button', () => this.resume());
    this.confirmTwice('start-button', () => saved !== null, () => this.startNew(true));
    this.confirmTwice('restart-button', () => true, () => this.startNew(false));
    click('again-button', () => this.startNew(false));
    click('intro-next', () => this.nextShot());
    click('intro-skip', () => this.beginPlay());
    click('settings-button', () => {
      this.settingsFromTitle = true;
      this.screens.go('pause');
    });
    click('credits-button', () => this.screens.go('credits'));
    click('credits-close', () => this.screens.go('title'));
    click('pause-book', () => this.openBook());
    click('map-book', () => this.openBook());
    click('book-close', () => this.resume());
    click('hint-button', () => this.takeHint());
    click('rescue-button', () => {
      this.player.teleport(START.x, START.z);
      this.resume();
    });
    click('resume-button', () => this.closePause());
    click('continue-button', () => this.resume());
    click('card-button', () => this.closeCard());
    // 카드의 모형은 끌어서 돌려 본다.
    const model = this.cardModel;
    model.addEventListener('pointerdown', (e) => {
      this.cardDragging = true;
      model.setPointerCapture(e.pointerId);
    });
    model.addEventListener('pointermove', (e) => {
      if (this.cardDragging) this.cardAngle += e.movementX * 0.012;
    });
    for (const type of ['pointerup', 'pointercancel'] as const) model.addEventListener(type, () => (this.cardDragging = false));
    click('use-button', () => this.interact());
    click('signal-button', () => this.changeSignal());
    click('map-button', () => this.openMap());
    click('map-close', () => this.resume());
    click('pause-button', () => this.screens.go('pause'));
    const perf = element<HTMLInputElement>('show-perf');
    perf.checked = query.has('perf');
    this.perf.show(perf.checked);
    perf.addEventListener('change', () => this.perf.show(perf.checked));
    const volume = element<HTMLInputElement>('volume');
    const sensitivity = element<HTMLInputElement>('sensitivity');
    volume.value = String(this.sound.volume * 100);
    sensitivity.value = String(this.input.sensitivity * 100);
    volume.addEventListener('input', () => (this.sound.volume = Number(volume.value) / 100));
    volume.addEventListener('change', () => this.sound.click());
    const quality = element<HTMLSelectElement>('quality');
    quality.value = this.quality;
    quality.addEventListener('change', () => {
      this.quality = quality.value as QualitySetting;
      this.autoQuality = new AutoQuality();
      this.applyQuality();
    });
    const music = element<HTMLInputElement>('music');
    const calm = element<HTMLInputElement>('calm');
    music.checked = this.sound.music;
    calm.checked = this.calm;
    music.addEventListener('change', () => (this.sound.music = music.checked));
    calm.addEventListener('change', () => {
      this.calm = calm.checked;
      document.body.classList.toggle('calm', this.calm);
    });
    for (const control of [volume, sensitivity, quality, music, calm])
      control.addEventListener('change', () =>
        this.store.saveSettings({ volume: this.sound.volume, sensitivity: this.input.sensitivity, quality: this.quality, music: this.sound.music, calm: this.calm }),
      );
    sensitivity.addEventListener('input', () => (this.input.sensitivity = Number(sensitivity.value) / 100));
  }

  private resume(): void {
    this.sound.start();
    this.playing = true;
    if (this.screens.go('explore')) this.input.capture();
  }

  private showScreen(name: ScreenName): void {
    for (const id of ['title', 'card', 'pause', 'complete', 'map', 'book', 'intro', 'credits'] as const) element(id).hidden = id !== name;
    this.hud.show(!['title', 'intro', 'credits', 'complete'].includes(name) && !(name === 'pause' && this.settingsFromTitle));
    if (name === 'title' || name === 'explore') this.settingsFromTitle = false;
    document.body.classList.toggle('from-title', this.settingsFromTitle);
    element('pause-title').textContent = this.settingsFromTitle ? '설정' : '일시정지';
    element('resume-button').textContent = this.settingsFromTitle ? '닫기' : '계속하기';
    this.stage.setNight(name === 'complete');
    if (name !== 'complete') this.fireworks.clear();
    this.input.reset();
    this.input.enabled = name === 'explore';
    if (name !== 'explore') this.input.release();
    if (name !== 'card') this.stage.closePreview();
    if (name === 'pause' || name === 'complete') this.save();
    const focus = { title: this.store.load() ? 'continue-save-button' : 'start-button', card: 'card-button', pause: 'resume-button', complete: 'again-button', map: 'map-close', book: 'book-close', intro: 'intro-next', credits: 'credits-close' };
    if (name === 'explore') (document.activeElement as HTMLElement | null)?.blur();
    else element(focus[name]).focus();
  }

  private distanceTo(p: { x: number; z: number }): number {
    return Math.hypot(this.player.x - p.x, this.player.z - p.z);
  }

  /** 가방 속 국보를 넣을 진열장 가운데 가장 가까운 곳. */
  private get returnPlace(): ReturnPlace | null {
    const places = this.state.bag.map((id) => ({
      id,
      distance: this.distanceTo(CASES[TREASURES.findIndex((t) => t.id === id)]!),
    }));
    return places.length ? places.reduce((a, b) => (b.distance < a.distance ? b : a)) : null;
  }

  /** 넣을 것이 없는 진열장 앞에서 보여줄 안내. */
  private get placeNote(): { text: string; label: string; ready: boolean } | null {
    const i = CASES.findIndex((c) => this.distanceTo(c) <= CASE_RANGE);
    if (i < 0) return null;
    const { id, name, signal } = TREASURES[i]!;
    const text = this.state.returned.includes(id) ? `${name} · 전시 중` : `${signalName(signal)}의 빈 진열장입니다`;
    return { text, label: '반환', ready: false };
  }

  private interact(): void {
    if (this.screens.current !== 'explore') return;
    const found = this.state.pickUp(this.player);
    if (found) {
      this.sound.pickup();
      navigator.vibrate?.(120);
      this.openCard(found.id);
      this.save();
    } else {
      const place = this.returnPlace;
      if (place && place.distance <= CASE_RANGE) this.returnTreasure(place.id);
      else if (this.distanceTo(MUSEUM_DESK) <= TALK_RANGE) this.talk();
    }
  }

  /** 안내대의 학예사가 진행 상황에 맞는 말을 해 준다. */
  private talk(): void {
    const { bag, returned, treasures } = this.state;
    const left = treasures.length - returned.length;
    const line = this.state.complete
      ? '국보가 모두 돌아왔어요. 탐정님 덕분이에요. 편히 둘러보세요!'
      : bag.length > 0
        ? '국보를 찾아오셨군요! 노란 표시가 뜬 진열장 앞에서 돌려주세요.'
        : returned.length === 0
          ? '지하철역에 한 번 들르면, 다음부터는 지도에서 바로 갈 수 있어요.'
          : left <= 3
            ? `이제 ${left}점만 남았어요. 조금만 더 힘내 주세요!`
            : `${returned.length}점이 돌아왔어요. 한참 헤매면 제가 힌트를 드릴게요.`;
    this.sound.click();
    this.hud.toast('학예사 한소율', line, 7);
  }

  private returnTreasure(id: string): void {
    if (this.state.returnOne(this.player, id) === null) return;
    this.sound.returned();
    const shelf = CASES[TREASURES.findIndex((t) => t.id === id)]!;
    if (!this.calm) this.confetti.burst({ x: shelf.x, y: 2.8, z: shelf.z, count: 160, speed: 2.6, up: 2.4, life: 2.6, colors: FESTIVE });
    this.save();
    this.hud.toast('국보 반환 완료', `${this.nameOf(id)} · 남은 국보 ${this.state.treasures.length - this.state.returned.length}점`);
    if (!this.state.complete) return;
    this.updateHud(0); // 탐험이 멈추기 전에 마지막 개수를 반영한다.
    const seconds = Math.round(this.state.playSeconds);
    element('complete-time').textContent = `${Math.floor(seconds / 60)}분 ${seconds % 60}초`;
    element('complete-places').textContent = `${this.visited.size} / ${LANDMARKS.length}`;
    this.screens.go('complete');
  }

  private changeSignal(): void {
    if (this.screens.current !== 'explore') return;
    if (!this.state.cycleSignal()) return;
    this.sound.click();
    this.level = 1;
    this.untilRefresh = 0;
    this.save();
  }

  private takeHint(): void {
    const target = this.state.locked;
    if (this.screens.current !== 'explore' || !target || this.hints.take() === null) return;
    this.sound.click();
    this.hud.toast(`힌트 · ${signalName(target.signal)}`, this.hintText(target));
    this.save();
  }

  /** 지금까지 연 힌트. 방향은 플레이어가 움직이면 달라진다. */
  private hintText(target: PlacedTreasure): string {
    const level = this.hints.levelOf(target.id);
    const { x, z } = target.position;
    const area = level >= 1 ? areaName(x, z) : '';
    return level >= 2 ? `${area} · 여기서 ${directionName(this.player, target.position)}` : area;
  }

  private nameOf(id: string): string {
    return TREASURES.find((t) => t.id === id)?.name ?? '';
  }

  private openCard(id: string, fromBook = false): void {
    this.cardFromBook = fromBook;
    element('card-kind').textContent = fromBook ? '도감' : '국보를 찾았습니다';
    const { treasure, spot } = this.chosen.find((c) => c.treasure.id === id)!;
    element('card-name').textContent = treasure.name;
    element('card-era').textContent = treasure.era;
    element('card-holder').textContent = treasure.holder;
    element('card-place').textContent = areaName(spot.x, spot.z);
    element('card-description').textContent = treasure.description;
    element<HTMLAnchorElement>('card-source').href = treasure.sourceUrl;
    element('card-button').textContent = fromBook ? '도감으로' : `가방에 넣기 (${this.state.bag.length} / ${BAG_CAPACITY})`;
    this.updateHud(0);
    this.stage.openPreview(id);
    this.cardAngle = 0;
    this.cardDragging = false;
    this.screens.go('card');
  }

  /** 1/60초마다 한 번. 규칙에 영향을 주는 계산은 모두 여기서 한다. */
  private step(dt: number): void {
    this.state.playSeconds += dt;
    this.player.update(dt, this.input.movement, this.camera.yaw);
    for (const l of LANDMARKS) {
      if (this.visited.has(l.id) || Math.hypot(this.player.x - l.x, this.player.z - l.z) > l.radius) continue;
      this.visited.add(l.id);
      this.hud.toast(`명소 발견 · ${l.name}`, l.description);
      this.sound.landmark();
      this.save();
      break;
    }
    for (const s of STATIONS) {
      if (this.stations.has(s.id) || this.distanceTo(s) > STATION_RANGE) continue;
      this.stations.add(s.id);
      this.hud.toast(`${s.name} 등록`, '이제 지도에서 눌러 바로 올 수 있습니다');
      this.sound.landmark();
      this.save();
    }
    if (this.safeSpot.update(dt, this.player)) this.hud.toast('안전한 곳으로 돌아왔습니다', '갇힌 곳에서 꺼냈습니다');
    const target = this.state.locked;
    const distance = target ? distanceBetween(this.player, target.position) : 0;
    if (this.hints.update(dt, target?.id ?? null, distance)) {
      this.hud.toast('힌트를 볼 수 있습니다', '찾기 어려우면 힌트 보기를 눌러 주세요');
    }
    const { x, z } = this.player;
    const atEdge = x <= BOUNDS.minX || x >= BOUNDS.maxX || z <= BOUNDS.minZ || z >= BOUNDS.maxZ;
    if (atEdge && !this.edgeWarned) this.hud.toast('여기까지입니다', '이 너머로는 갈 수 없습니다');
    this.edgeWarned = atEdge;
  }

  private updateDetector(dt: number): void {
    const target = this.state.locked;
    const distance = target ? distanceBetween(this.player, target.position) : null;
    // 신호음은 국보의 전파에서 나는 소리라서 반환소를 가리킬 때는 울리지 않는다.
    if (this.sound.updateDetector(dt, distance) && distance !== null && distance < 10) navigator.vibrate?.(25);
    this.untilRefresh -= dt;
    if (this.untilRefresh > 0) return;
    this.untilRefresh = DETECTOR_REFRESH;
    const place = this.returnPlace;
    const shown = distance ?? place?.distance ?? null;
    this.level = shown === null ? 1 : levelFor(shown, this.level);
    const title = target ? signalName(target.signal) : place ? '박물관까지' : '남은 신호 없음';
    this.hud.setDetector(title, shown, this.level);
    this.detective.setLamp(LEVEL_COLORS[this.level]);
  }

  private updateHud(dt: number): void {
    const { state, player } = this;
    const place = this.returnPlace;
    const near = LANDMARKS.map((l) => ({ l, d: Math.hypot(player.x - l.x, player.z - l.z) - l.radius })).sort((a, b) => a.d - b.d)[0]!;
    const goal = state.complete
      ? '모든 국보를 돌려주었습니다'
      : state.locked && !state.bagFull
        ? this.hints.levelOf(state.locked.id) > 0
          ? `${signalName(state.locked.signal)}: ${this.hintText(state.locked)}`
          : `목표: ${signalName(state.locked.signal)}의 국보를 찾으세요`
        : '목표: 용산 박물관에 국보를 돌려주세요';
    this.hud.setPlace(near.d < 0 ? near.l.name : areaName(player.x, player.z), goal);
    this.hud.setHintOffer(this.hints.available);
    this.hud.setCounts(`${state.returned.length} / ${state.treasures.length}`, `${this.visited.size} / ${LANDMARKS.length}`, `${state.bag.length} / ${BAG_CAPACITY}`);
    if (state.reachable(player)) {
      this.hud.setPrompt(
        state.bagFull
          ? { text: '가방이 가득 찼습니다. 먼저 돌려주세요', label: '줍기', ready: false }
          : { text: '국보 줍기', label: '줍기', ready: true },
      );
    } else if (place && place.distance <= CASE_RANGE) {
      this.hud.setPrompt({ text: `${this.nameOf(place.id)} 돌려주기`, label: '반환', ready: true });
    } else {
      const nearDesk = this.distanceTo(MUSEUM_DESK) <= TALK_RANGE;
      this.hud.setPrompt(this.placeNote ?? (nearDesk ? { text: '학예사와 이야기하기', label: '대화', ready: true } : null));
    }
    this.hud.update(dt);
    if (state.playSeconds > HELP_SECONDS) element('help').classList.add('gone');
  }

  /** 한강에서 바라본 야경과 불꽃놀이. */
  private updateEnding(dt: number, camera: THREE.PerspectiveCamera): void {
    const sway = this.calm ? 0 : Math.sin(this.time * 0.08) * 14;
    camera.position.set(158 + sway, 11, 222);
    camera.lookAt(48, 34, 20);
    if (this.calm) return;
    this.untilFirework -= dt;
    if (this.untilFirework > 0) return;
    this.untilFirework = 0.35 + Math.random() * 0.5;
    const color = FESTIVE[Math.floor(Math.random() * FESTIVE.length)]!;
    this.fireworks.burst({ x: -40 + Math.random() * 190, y: 62 + Math.random() * 42, z: 60 + Math.random() * 60, count: 150, speed: 24, life: 2.4, colors: [color, '#ffffff', color] });
    this.sound.firework();
  }

  private frame(now: number): void {
    const elapsed = Math.max(0, (now - this.last) / 1000);
    const dt = Math.min(elapsed, 0.1);
    this.last = now;
    this.time += dt;
    const { player, detective, stage } = this;
    const camera = this.camera.camera;

    const screen = this.screens.current;
    const onTitle = screen === 'title' || screen === 'credits' || (screen === 'pause' && this.settingsFromTitle);
    if (onTitle) {
      const a = Math.PI + (this.calm ? 0 : Math.sin(this.time * 0.05) * 0.35);
      camera.position.set(-130 - Math.sin(a) * 62, 17, -285 - Math.cos(a) * 62);
      camera.lookAt(-139, 9, -285);
    } else if (screen === 'intro') {
      if (this.intro.update(dt, camera, this.calm)) this.nextShot();
    } else if (screen === 'complete') {
      this.updateEnding(dt, camera);
    } else {
      if (this.screens.current === 'explore') {
        this.loop.advance(dt, (step) => this.step(step));
        const look = this.input.takeLook();
        this.camera.look(look.x, look.y);
        detective.update(dt, player.speed);
        this.updateDetector(dt);
        this.updateHud(dt);
      }
      this.camera.update(dt, player);
    }
    if (this.screens.current === 'intro') {
      // 마지막 컷에서 안내대 앞에 서서 학예사를 본다.
      detective.root.position.set(MUSEUM_DESK.x - 0.4, 0, MUSEUM_DESK.z + 1.9);
      detective.root.rotation.y = Math.PI;
      detective.root.visible = this.intro.index === 3;
    } else {
      detective.root.position.set(player.x, player.y, player.z);
      detective.root.rotation.y = player.yaw;
      detective.root.visible = !onTitle && screen !== 'complete' && !this.camera.tooClose;
    }
    const remaining = new Set(this.state.remaining.map((t) => t.id));
    for (const view of this.views) view.update(dt, this.calm ? 0 : this.time, player, remaining.has(view.treasure.id));
    this.confetti.update(dt);
    this.fireworks.update(dt);
    if (this.playing || screen === 'intro') this.sound.updateMusic(dt);
    this.museum.update(this.calm ? 0 : this.time, screen === 'intro' ? camera.position : player, this.state.returned, this.state.bag);
    this.fountain.update(this.time, camera.position);
    this.walkers.update(this.time, camera.position, this.input.isTouch ? 90 : 140);
    if (screen === 'intro') stage.focus(camera.position.x, camera.position.z);
    else stage.focus(player.x, player.z);
    if (this.screens.current === 'card') {
      if (!this.cardDragging && !this.calm) this.cardAngle += dt * 0.7;
      stage.renderPreview(this.cardModel, this.cardAngle);
    }
    stage.render(camera);
    this.perf.update(elapsed);
    if (this.quality === 'auto' && this.screens.current === 'explore' && this.autoQuality.update(elapsed)) this.applyQuality();
  }
}

const game = new Game();
// 자동 테스트에서만 게임 내부를 들여다본다.
if (query.has('test')) (window as unknown as { game: Game }).game = game;
