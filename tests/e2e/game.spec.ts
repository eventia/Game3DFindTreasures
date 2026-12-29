import { expect, test, type Page, type TestInfo } from '@playwright/test';

type TestGame = {
  player: { x: number; z: number; teleport(x: number, z: number): void };
  camera: { yaw: number };
  screens: { current: string };
  hints: { update(dt: number, targetId: string | null, distance: number): boolean };
  state: { treasures: { id: string; position: { x: number; z: number } }[]; lockedId: string | null };
};
declare global {
  interface Window {
    game: TestGame;
  }
}

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('./?test&perf&seed=5');
});
test.afterEach(() => expect(errors).toEqual([]));

/** 사람이 눈으로 확인할 캡처. 합격 여부와 관계없어 CI에서는 생략한다. */
const capture = async (page: Page, info: TestInfo, name: string) => {
  if (!process.env.CI) await page.screenshot({ path: info.outputPath(name) });
};
const start = async (page: Page) => {
  await page.locator('#start-button').click();
  const skip = page.locator('#intro-skip');
  if (await skip.isVisible()) await skip.click();
};
const position = (page: Page) => page.evaluate(() => ({ x: window.game.player.x, z: window.game.player.z }));
/** 신호 번호 순서로 놓인 진열장의 위치. */
const caseOf = (index: number) => ({ x: -82 + (index % 6) * 8, z: index < 6 ? 100 : 113 });
const goTo = (page: Page, x: number, z: number) => page.evaluate(([a, b]) => window.game.player.teleport(a!, b!), [x, z]);

/** PC에서 게임을 멈춘다. 자동 검사용 WebKit은 마우스를 고정하지 못해 Esc 키가 게임에 바로 온다. */
const leaveWithMouse = async (page: Page, info: TestInfo) => {
  if (info.project.name === 'webkit') return page.keyboard.press('Escape');
  await page.waitForFunction(() => document.pointerLockElement !== null);
  await page.evaluate(() => document.exitPointerLock());
};

/** 카드 캔버스에 실제로 그려진 색의 수. 비어 있으면 1이다. */
const drawnColors = (page: Page) =>
  page.evaluate(() => {
    const canvas = document.getElementById('card-model') as HTMLCanvasElement;
    const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
    const seen = new Set<number>();
    for (let i = 0; i < data.length; i += 4) seen.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
    return seen.size;
  });

test('국보 12점을 찾아 세 점씩 돌려주면 게임이 끝난다', async ({ page }, info) => {
  const touch = info.project.name === 'mobile';
  const use = () => (touch ? page.locator('#use-button').click() : page.keyboard.press('e'));
  await capture(page, info, '1-title.png');
  await start(page);
  await expect(page.locator('#hud')).toBeVisible();
  await expect(page.locator('#distance')).toHaveText(/^\d+$/);
  await capture(page, info, '2-explore.png');

  const spots = await page.evaluate(() => window.game.state.treasures.map((t) => t.position));
  expect(spots).toHaveLength(12);
  for (const [i, spot] of spots.entries()) {
    const held = (i % 3) + 1;
    await goTo(page, spot.x - 1.2, spot.z);
    await expect(page.locator('#prompt')).toHaveText(/국보 줍기/);
    if (i === 0) await capture(page, info, '3-found.png');
    await use();
    await expect(page.locator('#card')).toBeVisible();
    await expect(page.locator('#card-button')).toHaveText(`가방에 넣기 (${held} / 3)`);
    await expect.poll(() => drawnColors(page), { message: '카드에 국보 모형이 그려져야 한다' }).toBeGreaterThan(20);
    await capture(page, info, `card-${String(i + 1).padStart(2, '0')}.png`);
    await page.locator('#card-button').click();
    await expect(page.locator('#card')).toBeHidden();
    if (held < 3) continue;

    // 가방이 가득 차면 탐지기가 박물관의 가장 가까운 제 번호 진열장까지의 거리를 보여준다.
    await expect(page.locator('#signal')).toHaveText('박물관까지');
    const toCase = Math.min(...[i - 2, i - 1, i].map((j) => Math.hypot(spot.x - 1.2 - caseOf(j).x, spot.z - caseOf(j).z)));
    await expect.poll(async () => Math.abs(Number(await page.locator('#distance').textContent()) - toCase)).toBeLessThan(3);
    for (let k = 0; k < 3; k++) {
      await goTo(page, caseOf(i - 2 + k).x, caseOf(i - 2 + k).z - 2.2);
      await expect(page.locator('#prompt')).toHaveText(/돌려주기/);
      await use();
      await expect(page.locator('#count-returned')).toHaveText(`${i - 1 + k} / 12`);
    }
  }
  await expect(page.locator('#complete')).toBeVisible();
  await capture(page, info, '9-complete.png');
  await page.locator('#again-button').click();
  await expect(page.locator('#count-returned')).toHaveText('0 / 12');
});

test('박물관의 제 번호 진열장에 돌려주면 전시된다', async ({ page }, info) => {
  const use = () => (info.project.name === 'mobile' ? page.locator('#use-button').click() : page.keyboard.press('e'));
  await start(page);
  const spots = await page.evaluate(() => window.game.state.treasures.slice(0, 2).map((t) => t.position));
  for (const spot of spots) {
    await goTo(page, spot.x - 1.2, spot.z);
    await expect(page.locator('#prompt')).toHaveText(/국보 줍기/);
    await use();
    await page.locator('#card-button').click();
  }
  // 5번 진열장은 비어 있고, 2번 진열장에는 가방에 나중에 넣은 2번 국보를 넣을 수 있다.
  await goTo(page, -50, 97.6);
  await expect(page.locator('#prompt')).toHaveText(/신호 05의 빈 진열장/);
  await goTo(page, -74, 97.6);
  await expect(page.locator('#place-name')).toHaveText('서울국보박물관');
  await expect(page.locator('#prompt')).toHaveText(/황남대총 북분 금관 돌려주기/);
  await capture(page, info, 'museum-before.png');
  await use();
  await expect(page.locator('#count-returned')).toHaveText('1 / 12');
  await expect(page.locator('#count-bag')).toHaveText('1 / 3');
  await expect(page.locator('#prompt')).toHaveText(/황남대총 북분 금관 · 전시 중/);
  await capture(page, info, 'museum-after.png');
});

test('새로고침해도 이어서 할 수 있고, 새 게임은 두 번 눌러야 시작된다', async ({ page }, info) => {
  await start(page);
  const spot = await page.evaluate(() => window.game.state.treasures[4]!.position);
  await goTo(page, spot.x - 1.2, spot.z);
  await expect(page.locator('#prompt')).toHaveText(/국보 줍기/);
  if (info.project.name === 'mobile') await page.locator('#use-button').click();
  else await page.keyboard.press('e');
  await page.locator('#card-button').click();
  await expect(page.locator('#count-bag')).toHaveText('1 / 3');
  await goTo(page, 20, -185);
  const before = await page.evaluate(() => ({ spots: window.game.state.treasures, locked: window.game.state.lockedId }));

  await page.goto('./?test');
  await expect(page.locator('#continue-save-button')).toBeVisible();
  await capture(page, info, 'title-saved.png');
  await page.locator('#continue-save-button').click();
  await expect(page.locator('#count-bag')).toHaveText('1 / 3');
  expect(await page.evaluate(() => ({ spots: window.game.state.treasures, locked: window.game.state.lockedId }))).toEqual(before);
  const at = await position(page);
  expect(Math.hypot(at.x - 20, at.z + 185)).toBeLessThan(1);

  await page.goto('./?test');
  await start(page);
  await expect(page.locator('#title')).toBeVisible();
  await expect(page.locator('#start-button')).toHaveText(/한 번 더/);
  await start(page);
  await expect(page.locator('#count-bag')).toHaveText('0 / 3');
});

test('저장이 깨져 있으면 새 게임으로 시작한다', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('find-treasures:save', '{"version":1,"bag":'));
  await page.goto('./?test');
  await expect(page.locator('#continue-save-button')).toBeHidden();
  await start(page);
  await expect(page.locator('#distance')).toHaveText(/^\d+$/);
});

test('오래 헤매면 힌트를 받을 수 있다', async ({ page }, info) => {
  await start(page);
  await expect(page.locator('#distance')).toHaveText(/^\d+$/);
  await expect(page.locator('#hint-button')).toBeHidden();
  const stall = () => page.evaluate(() => window.game.hints.update(121, window.game.state.lockedId, 999));
  const take = () => (info.project.name === 'mobile' ? page.locator('#hint-button').click() : page.keyboard.press('h'));
  await stall();
  await expect(page.locator('#hint-button')).toBeVisible();
  await capture(page, info, 'hint-offer.png');
  await take();
  await expect(page.locator('#hint-button')).toBeHidden();
  await expect(page.locator('#goal')).toHaveText(/^신호 \d\d: \S+/);
  await expect(page.locator('#goal')).not.toHaveText(/여기서/);
  await stall();
  await take();
  await expect(page.locator('#goal')).toHaveText(/여기서 (동|서|남|북)/);
  await capture(page, info, 'hint-taken.png');
});

test('물길에 빠지면 안전한 곳으로 돌아온다', async ({ page }) => {
  await start(page);
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    window.game.player.x = 60; // 청계천 한가운데
    window.game.player.z = -185;
  });
  await expect(page.locator('#toast')).toHaveText(/안전한 곳으로/);
  const at = await position(page);
  expect(Math.hypot(at.x + 62, at.z - 95)).toBeLessThan(3);
});

test('지도에서 가 본 지하철역으로 이동한다', async ({ page }, info) => {
  const openMap = () => (info.project.name === 'mobile' ? page.locator('#map-button').click() : page.keyboard.press('m'));
  await start(page);
  await openMap();
  await expect(page.locator('#map')).toBeVisible();
  await expect(page.locator('[data-station=yongsan]')).toBeEnabled();
  await expect(page.locator('[data-station=jamsil]')).toBeDisabled();
  await page.locator('#map-close').click();
  await expect(page.locator('#map')).toBeHidden();

  await goTo(page, 396, 367);
  await expect(page.locator('#toast')).toHaveText(/잠실역 등록/);
  await goTo(page, -130, -230);
  await expect(page.locator('#count-places')).toHaveText(/^[1-9]\d* \/ 12$/);
  await openMap();
  await capture(page, info, 'map.png');
  await page.locator('[data-station=jamsil]').click();
  await expect(page.locator('#map')).toBeHidden();
  const at = await position(page);
  expect(Math.hypot(at.x - 396, at.z - 366)).toBeLessThan(2);

  // 등록한 역은 새로고침해도 남는다.
  await page.goto('./?test');
  await page.locator('#continue-save-button').click();
  await openMap();
  await expect(page.locator('[data-station=jamsil]')).toBeEnabled();
});

test('M 키로 일시정지와 도감에서도 지도를 열고, 한글 입력에서도 열린다', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', '키보드 검사');
  const map = page.locator('#map');
  // 타이틀에서 연 설정에서는 아직 지도를 볼 수 없다.
  await page.locator('#settings-button').click();
  await page.keyboard.press('m');
  await expect(map).toBeHidden();
  await page.locator('#resume-button').click();
  await start(page);
  await leaveWithMouse(page, info);
  await expect(page.locator('#pause')).toBeVisible();
  await page.keyboard.press('m');
  await expect(map).toBeVisible();
  await page.keyboard.press('b');
  await expect(page.locator('#book')).toBeVisible();
  await page.keyboard.press('m');
  await expect(map).toBeVisible();
  await page.keyboard.press('m');
  await expect(map).toBeHidden();
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ㅡ', code: '' })));
  await expect(map).toBeVisible();
});

test('직접 움직이면 거리 숫자가 바뀐다', async ({ page }, info) => {
  await start(page);
  await expect(page.locator('#distance')).toHaveText(/^\d+$/);
  const before = await position(page);
  const distance = await page.locator('#distance').textContent();
  if (info.project.name === 'mobile') {
    const cdp = await page.context().newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', points: { x: number; y: number; id: number }[]) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
    const yaw = await page.evaluate(() => window.game.camera.yaw);
    await touch('touchStart', [{ x: 150, y: 260, id: 1 }]);
    await touch('touchMove', [{ x: 150, y: 330, id: 1 }]);
    // 걷는 동안 다른 손가락으로 시점을 돌린다.
    await touch('touchStart', [{ x: 150, y: 330, id: 1 }, { x: 550, y: 200, id: 2 }]);
    await touch('touchMove', [{ x: 150, y: 330, id: 1 }, { x: 590, y: 200, id: 2 }]);
    await page.waitForTimeout(1500);
    await capture(page, info, 'walk.png');
    await touch('touchEnd', []);
    expect(await page.evaluate(() => window.game.camera.yaw)).toBeLessThan(yaw - 0.05);
  } else {
    await page.keyboard.down('Shift');
    await page.keyboard.down('s');
    await page.waitForTimeout(1500);
    await page.keyboard.up('s');
    await page.keyboard.up('Shift');
  }
  const after = await position(page);
  expect(Math.hypot(after.x - before.x, after.z - before.z)).toBeGreaterThan(2);
  await expect(page.locator('#distance')).not.toHaveText(distance!);
});

test('일시정지하면 멈추고, 신호를 바꿀 수 있다', async ({ page }, info) => {
  await start(page);
  await expect(page.locator('#signal')).toHaveText(/신호 0\d/);
  const signal = await page.locator('#signal').textContent();
  if (info.project.name === 'mobile') await page.locator('#signal-button').click();
  else await page.keyboard.press('q');
  await expect(page.locator('#signal')).not.toHaveText(signal!);
  if (info.project.name === 'mobile') {
    await page.locator('#pause-button').click();
  } else {
    // 마우스가 고정된 동안 Esc는 브라우저가 가로채 고정만 푼다. 그때 게임이 멈춰야 한다.
    await leaveWithMouse(page, info);
  }
  await expect(page.locator('#pause')).toBeVisible();
  const before = await position(page);
  await page.keyboard.down('w');
  await page.waitForTimeout(400);
  await page.keyboard.up('w');
  expect(await position(page)).toEqual(before);
  await page.locator('#resume-button').click();
  await expect(page.locator('#pause')).toBeHidden();
});

test('fps 표시를 메뉴에서 켤 수 있고 노치에 가려지지 않는다', async ({ page }, info) => {
  const notch = 59;
  if (info.project.name === 'mobile') {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { left: notch, right: notch, bottom: 21 } });
  }
  await page.goto('./?test');
  await start(page);
  await expect(page.locator('#perf')).toBeHidden();
  if (info.project.name === 'mobile') await page.locator('#pause-button').click();
  else await leaveWithMouse(page, info);
  await page.locator('#show-perf').check();
  await capture(page, info, 'pause.png');
  await page.locator('#resume-button').click();
  await expect(page.locator('#perf')).toHaveText(/fps \d+/);
  if (info.project.name === 'mobile') expect((await page.locator('#perf').boundingBox())!.x).toBeGreaterThan(notch);
  await capture(page, info, 'perf.png');
});

test('이야기 네 컷을 넘기거나 기다리면 게임이 시작된다', async ({ page }, info) => {
  await page.locator('#start-button').click();
  const titles: string[] = [];
  for (let i = 0; i < 3; i++) {
    await expect(page.locator('#intro')).toBeVisible();
    titles.push((await page.locator('#intro-title').textContent())!);
    await capture(page, info, `intro-${i + 1}.png`);
    await page.locator('#intro-next').click();
  }
  // 마지막 컷은 그냥 두어도 저절로 넘어간다.
  titles.push((await page.locator('#intro-title').textContent())!);
  expect(new Set(titles).size).toBe(4);
  await expect(page.locator('#intro')).toBeHidden({ timeout: 60_000 });
  await expect(page.locator('#hud')).toBeVisible();
  await expect(page.locator('#toast')).toHaveText(/학예사/);
});

test('도감에서 찾은 국보와 가 본 명소를 본다', async ({ page }, info) => {
  const touch = info.project.name === 'mobile';
  const openBook = async () => {
    if (!touch) return page.keyboard.press('b');
    await page.locator('#map-button').click();
    await page.locator('#map-book').click();
  };
  await start(page);
  await openBook();
  await expect(page.locator('.book-item')).toHaveCount(12);
  await expect(page.locator('.book-item:enabled')).toHaveCount(0);
  await page.locator('#book-close').click();

  const spot = await page.evaluate(() => window.game.state.treasures[1]!.position);
  await goTo(page, spot.x - 1.2, spot.z);
  await expect(page.locator('#prompt')).toHaveText(/국보 줍기/);
  if (touch) await page.locator('#use-button').click();
  else await page.keyboard.press('e');
  await page.locator('#card-button').click();
  await goTo(page, -130, -230);
  await expect(page.locator('#count-places')).toHaveText(/^[1-9]/);
  await openBook();
  await expect(page.locator('[data-treasure=crown]')).toContainText('황남대총 북분 금관');
  await page.locator('[data-treasure=crown]').click();
  await expect(page.locator('#card')).toBeVisible();
  await expect(page.locator('#card-source')).toHaveAttribute('href', /ccbaCpno=1113701910000/);
  await expect.poll(() => drawnColors(page)).toBeGreaterThan(20);
  await page.locator('#card-button').click();
  await expect(page.locator('#book')).toBeVisible();
  await page.locator('#tab-landmarks').click();
  await expect(page.locator('.book-place')).toHaveCount(12);
  await expect(page.locator('.book-place.seen a').first()).toHaveAttribute('href', /^https:/);
  await capture(page, info, 'book.png');
  await page.locator('#book-close').click();
  await expect(page.locator('#book')).toBeHidden();
  // 도감에서 본 국보가 가방에 또 들어가면 안 된다.
  await expect(page.locator('#count-bag')).toHaveText('1 / 3');
});

test('타이틀에서 설정을 바꾸고, 안내대에서 학예사와 이야기한다', async ({ page }, info) => {
  await page.locator('#credits-button').click();
  await expect(page.locator('#credits')).toContainText('허구');
  await page.locator('#credits-close').click();
  await page.locator('#settings-button').click();
  await expect(page.locator('#restart-button')).toBeHidden();
  await page.locator('#calm').check();
  await page.locator('#music').uncheck();
  await page.locator('#resume-button').click();
  await expect(page.locator('#title')).toBeVisible();
  await page.goto('./?test&seed=5');
  await page.locator('#settings-button').click();
  await expect(page.locator('#calm')).toBeChecked();
  await expect(page.locator('#music')).not.toBeChecked();
  await page.locator('#resume-button').click();
  await start(page);
  await goTo(page, -47, 92.8);
  await expect(page.locator('#prompt')).toHaveText(/이야기하기/);
  if (info.project.name === 'mobile') await page.locator('#use-button').click();
  else await page.keyboard.press('e');
  await expect(page.locator('#toast')).toHaveText(/지하철역/);
});
