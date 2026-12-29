import { expect, test, type Page, type TestInfo } from '@playwright/test';

type TestGame = {
  player: { x: number; z: number; teleport(x: number, z: number): void };
  camera: { yaw: number };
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
const start = (page: Page) => page.locator('#start-button').click();
const position = (page: Page) => page.evaluate(() => ({ x: window.game.player.x, z: window.game.player.z }));
const goTo = (page: Page, x: number, z: number) => page.evaluate(([a, b]) => window.game.player.teleport(a!, b!), [x, z]);

/** 카드 캔버스에 실제로 그려진 색의 수. 비어 있으면 1이다. */
const drawnColors = (page: Page) =>
  page.evaluate(() => {
    const canvas = document.getElementById('card-model') as HTMLCanvasElement;
    const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
    const seen = new Set<number>();
    for (let i = 0; i < data.length; i += 4) seen.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
    return seen.size;
  });

test('국보 두 점을 찾아 돌려주면 시험판이 끝난다', async ({ page }, info) => {
  const touch = info.project.name === 'mobile';
  const use = () => (touch ? page.locator('#use-button').click() : page.keyboard.press('e'));
  await capture(page, info, '1-title.png');
  await start(page);
  await expect(page.locator('#hud')).toBeVisible();
  await expect(page.locator('#distance')).toHaveText(/^\d+$/);
  await page.waitForTimeout(500);
  await capture(page, info, '2-explore.png');

  const spots = await page.evaluate(() => window.game.state.treasures.map((t) => t.position));
  for (const [i, spot] of spots.entries()) {
    await goTo(page, spot.x - 1.5, spot.z);
    await expect(page.locator('#prompt')).toHaveText(/국보 줍기/);
    await page.waitForTimeout(700);
    await capture(page, info, `3-found-${i}.png`);
    await use();
    await expect(page.locator('#card')).toBeVisible();
    await expect(page.locator('#card-button')).toHaveText(`가방에 넣기 (${i + 1} / 3)`);
    await expect.poll(() => drawnColors(page), { message: '카드에 국보 모형이 그려져야 한다' }).toBeGreaterThan(20);
    await page.waitForTimeout(300);
    await capture(page, info, `4-card-${i}.png`);
    await page.locator('#card-button').click();
    await expect(page.locator('#card')).toBeHidden();
  }
  // 모두 주우면 탐지기가 반환소까지의 거리를 보여준다.
  await expect(page.locator('#signal')).toHaveText('반환소까지');
  const toBooth = Math.hypot(spots[1]!.x - 1.5 + 112, spots[1]!.z + 244);
  await expect.poll(async () => Math.abs(Number(await page.locator('#distance').textContent()) - toBooth)).toBeLessThan(2);
  await capture(page, info, '5-go-back.png');
  await goTo(page, -112, -241.5);
  await expect(page.locator('#distance')).toHaveText(/^[23]$/);
  await expect(page.locator('#prompt')).toHaveText(/돌려주기/);
  await use();
  await expect(page.locator('#count-returned')).toHaveText('1 / 2');
  await capture(page, info, '5-return.png');
  await use();
  await expect(page.locator('#complete')).toBeVisible();
  await page.locator('#again-button').click();
  await expect(page.locator('#count-returned')).toHaveText('0 / 2');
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
    await page.waitForFunction(() => document.pointerLockElement !== null);
    await page.evaluate(() => document.exitPointerLock());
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
  else await page.evaluate(() => document.exitPointerLock());
  await page.locator('#show-perf').check();
  await capture(page, info, 'pause.png');
  await page.locator('#resume-button').click();
  await expect(page.locator('#perf')).toHaveText(/fps \d+/);
  if (info.project.name === 'mobile') expect((await page.locator('#perf').boundingBox())!.x).toBeGreaterThan(notch);
  await capture(page, info, 'perf.png');
});
