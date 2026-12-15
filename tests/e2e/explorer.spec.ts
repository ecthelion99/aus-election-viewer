import { expect, test } from '@playwright/test';

test('select, replay, share and revisit a seat', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await page.goto('/');
  await expect(page.locator('path[role=button]')).toHaveCount(88);
  await expect(page.getByText('First preferences', { exact: true })).toBeVisible();
  await page.screenshot({ path: '.cache/desktop.png' });
  await button('Next step').click();
  await expect(page.getByText('Rob McCathie excluded', { exact: true })).toBeVisible();
  await button('Last step').click();
  await expect(page.getByText('31,907')).toBeVisible();
  await button('Preference flows').click();
  await expect(page.getByText('48.7%')).toBeVisible();
  await page.reload();
  await expect(page.getByText('48.7%')).toBeVisible();
  await button('Count replay').click();
  await expect(page.getByText('31,907')).toBeVisible();
  await button('Footscray').click();
  await expect(page.getByRole('heading', { name: 'Footscray' })).toBeVisible();
  await button('Statewide').click();
  await page.screenshot({ path: '.cache/state.png' });
  await page.getByRole('textbox', { name: 'Search districts' }).fill('Brighton');
  await page.getByRole('textbox', { name: 'Search districts' }).press('Enter');
  await expect(page.getByText(/Elected: James Newbury/)).toBeVisible();
  await button('Share').click();
  await expect(page.getByLabel('Share URL')).toHaveValue(/district=brighton/);
});

test('clear on the bay, combine filters and share the result', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const melbourne = page.locator('path[aria-label="Melbourne"]');
  await expect(melbourne).toHaveAttribute('aria-pressed', 'true');
  const map = page.locator('svg.map');
  const transform = await map.locator('g').first().getAttribute('transform');
  await map.click({ position: { x: 315, y: 575 } });
  await expect(page.getByRole('heading', { name: 'Explore districts' })).toBeVisible();
  await expect(page.locator('path[aria-pressed=true]')).toHaveCount(0);
  await expect(map.locator('g').first()).toHaveAttribute('transform', transform!);
  await page.getByLabel('Party to rank').selectOption('ALP');
  await page.getByLabel('Rank by').selectOption('final');
  await expect(melbourne).toHaveAttribute('fill', '#e6e8ee');
  await page.getByLabel('Finish').selectOption('3');
  await page.getByLabel('Colour by').selectOption('transfer');
  await page.getByLabel('From party').selectOption('ON');
  await page.getByLabel('To party').selectOption('GRN');
  await expect(melbourne).toHaveAccessibleDescription('ALP #3 · ON → GRN · 10.0%');
  await page.getByLabel('Colour by').selectOption('estimate');
  await expect(melbourne).toHaveAccessibleDescription(/≈ 22.8%/);
  await page.reload();
  await expect(page.getByLabel('From party')).toHaveValue('ON');
  await page.getByRole('button', { name: /^Melbourne ALP/ }).click();
  await expect(page.getByRole('heading', { name: 'Melbourne' })).toBeVisible();
  await expect(melbourne).toHaveAccessibleDescription(/≈ 22.8%/);
  await page.getByRole('button', { name: 'Clear selection' }).click();
  await page.getByRole('button', { name: 'Reset filters' }).click();
  await expect(page.getByLabel('Colour by')).toHaveValue('leader');
  await expect(page.getByLabel('Party to rank')).toHaveValue('');
});

test('district focus follows its shape and the diagram follows the replay', async ({ page }) => {
  await page.goto('/?district=thomastown&step=2');
  const district = page.locator('path[aria-label="Thomastown"]');
  await district.focus();
  await expect(district).toHaveCSS('outline-style', 'none');
  const first = page.locator('tbody tr').first();
  await expect(first).toContainText('Belinda Stojcevski');
  const eliminated = page.getByRole('button', { name: /Eliminated candidates/ });
  await expect(eliminated).toHaveText('Eliminated candidates (2)');
  await expect(page.locator('tbody .out')).toHaveCount(2);
  await eliminated.click();
  await expect(page.locator('tbody .out')).toHaveCount(0);
  const toggle = page.locator('table ~ details summary', { hasText: 'Transfer diagram' });
  await toggle.click();
  const recipients = page.locator('details li');
  await expect(recipients).toHaveCount(4);
  await page.getByRole('button', { name: 'Next step' }).click();
  await expect(recipients).toHaveCount(3);
  await expect(eliminated).toHaveText('Eliminated candidates (3)');
  await expect(eliminated).toHaveAttribute('aria-expanded', 'false');
  await eliminated.click();
  await expect(page.locator('tbody .out')).toHaveCount(3);
  await expect(page.locator('.diagram svg path')).toHaveCount(3);
  await expect(first).toContainText('Bronwyn Halfpenny');
  await page.locator('details').screenshot({ path: '.cache/diagram.png' });
  await page.getByRole('button', { name: 'Previous step' }).click();
  await expect(first).toContainText('Belinda Stojcevski');
  await expect(recipients).toHaveCount(4);
  await page.getByRole('button', { name: 'First preferences' }).click();
  await expect(recipients).toHaveCount(0);
  await expect(eliminated).toHaveCount(0);
  await expect(page.locator('details p')).toContainText('Advance to the first exclusion');
  await toggle.click();
  await expect(page.locator('details p')).toBeHidden();
});

for (const viewport of [
  { width: 1280, height: 760 },
  { width: 390, height: 844 }
]) {
  test(`replay controls stay above the open diagram at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/?district=melbourne&step=1');
    const next = page.getByRole('button', { name: 'Next step' });
    const diagram = page.locator('.diagram');
    await page.locator('summary', { hasText: 'Transfer diagram' }).click();
    await expect(diagram).toBeInViewport({ ratio: 0.99 });
    await expect(next).toBeInViewport({ ratio: 1 });
    const bounds = await next.boundingBox();
    expect(bounds!.y + bounds!.height).toBeLessThan((await diagram.boundingBox())!.y);
    // Click at the visible position, without Playwright scrolling the button into view.
    await page.mouse.click(bounds!.x + bounds!.width / 2, bounds!.y + bounds!.height / 2);
    await expect(page.getByText('Step 2 of 7')).toBeVisible();
    await expect(diagram).toBeInViewport({ ratio: 0.99 });
    await expect(next).toBeInViewport({ ratio: 1 });
  });
}

test('mobile layout and missing distributions', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByText('Ellen Sandell')).toBeVisible();
  await expect(page.locator('path[role=button]')).toHaveCount(88);
  await page.screenshot({ path: '.cache/mobile.png', fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.goto('/?district=ripon');
  await expect(page.getByText('Distribution not yet available')).toBeVisible();
});
