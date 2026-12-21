import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

async function enter(page: Page, path = '/') {
  await page.goto(path);
  await page.getByRole('button', { name: 'Continue with demo account' }).click();
}

async function chooseOption(page: Page, label: string, option: string) {
  await page.getByRole('combobox', { name: label, exact: true }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}

test('private routes, invalid and valid sign-in, profile, persistence and sign-out', async ({ page }) => {
  await page.goto('/inspections');
  await expect(page).toHaveURL(/sign-in/);
  await page.getByLabel('Email', { exact: true }).fill('wrong@example.com');
  await page.getByLabel('Password', { exact: true }).fill('wrong');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('incorrect');
  await page.getByRole('button', { name: 'Continue with demo account' }).click();
  await expect(page.getByRole('heading', { name: 'Detection history' })).toBeVisible();
  await page.getByRole('button', { name: 'Account options' }).click();
  await page.getByRole('link', { name: 'Profile', exact: true }).click();
  const profile = page.getByRole('main');
  const edit = profile.getByRole('button', { name: 'Edit profile' });
  const name = profile.getByRole('textbox', { name: 'Display name' });
  const photo = profile.getByRole('img', { name: 'Profile photo' });
  const upload = profile.getByLabel('Profile photo file');
  await expect(profile.getByRole('textbox')).toHaveCount(0);
  await expect(profile.getByText('Display name', { exact: true })).toHaveCount(0);
  await expect(profile.getByText('Demo researcher account', { exact: true })).toBeVisible();
  await expect(profile.getByRole('definition')).toHaveText(['researcher@roadvision.demo', 'Researcher']);

  await edit.click();
  await expect(name).toBeFocused();
  await name.fill('Discard this draft');
  await upload.setInputFiles('public/images/clear.jpg');
  await expect(photo).toBeVisible();
  await profile.getByRole('button', { name: 'Cancel' }).click();
  await expect(edit).toBeFocused();
  await expect(photo).toHaveCount(0);
  await expect(profile.getByText('Alex Morgan', { exact: true })).toBeVisible();

  await edit.click();
  await name.fill('Taylor Researcher');
  await upload.setInputFiles('public/images/clear.jpg');
  await expect(photo).toBeVisible();
  await profile.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByText('Profile saved.')).toBeVisible();
  await expect(name).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Account options' }).locator('img')).toHaveAttribute('src', /^data:image\/jpeg;base64,/);
  await page.reload();
  await expect(profile.getByText('Taylor Researcher', { exact: true })).toBeVisible();
  await expect(photo).toBeVisible();
  await edit.click();
  await profile.getByRole('button', { name: 'Remove photo' }).click();
  await profile.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByText('Profile saved.')).toBeVisible();
  await page.reload();
  await expect(profile.getByText('Taylor Researcher', { exact: true })).toBeVisible();
  await expect(photo).toHaveCount(0);
  await page.getByRole('button', { name: 'Account options' }).click();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/sign-in/);
  await page.goto('/models');
  await expect(page).toHaveURL(/sign-in/);
});

test('reference images recover when the service worker misses API requests', async ({ page }) => {
  await enter(page);
  const main = page.getByRole('main');
  await expect(main.locator('.metric-card').first()).toContainText('24');
  const browserSession = await page.context().newCDPSession(page);
  await browserSession.send('Network.enable');
  await browserSession.send('Network.setBypassServiceWorker', { bypass: true });

  await page.route('**/api/samples', (route) => route.fulfill({ contentType: 'application/json', body: '{' }), { times: 1 });
  await main.getByRole('link', { name: 'New detection' }).click();
  await expect(main.getByRole('heading', { name: 'Reference images' })).toBeVisible();
  await expect(main.getByText(/results are simulated|reference images include annotated road defects/i)).toHaveCount(0);
  await expect(main.getByRole('alert')).toContainText('The server returned an unreadable response.');

  await page.route('**/api/samples', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>RoadVision</title>' }), { times: 1 });
  await main.getByRole('button', { name: 'Try again' }).click();
  await main.getByRole('button', { name: 'Pothole segment' }).click();
  await main.getByRole('button', { name: 'Run detection' }).click();
  await expect(main.getByRole('heading', { name: 'Inspection details' })).toBeVisible();
  await expect(main.getByRole('button', { name: 'Pothole, 97% confidence' })).toBeVisible();
});

test('demo detection retries, shows aligned boxes and updates history, analytics and notices once', async ({ page }) => {
  await enter(page, '/?mock=detection-error');
  await expect(page.getByText('24', { exact: true }).first()).toBeVisible();
  const banner = page.getByRole('group', { name: 'Inspection notification' });
  await expect(banner).toHaveCount(0);
  await page.getByRole('link', { name: 'New detection' }).first().click();
  await page.getByRole('button', { name: 'Pothole segment' }).click();
  await page.getByRole('button', { name: 'Run detection' }).click();
  await expect(page.getByRole('button', { name: 'Processing image' })).toBeDisabled();
  await expect(page.getByRole('alert')).toContainText('The detection service did not respond.');
  await expect(banner).toHaveCount(0);
  await page.getByRole('button', { name: 'Retry detection' }).click();
  await expect(page.getByRole('heading', { name: 'Inspection details' })).toBeVisible();
  await expect(banner).toContainText('Inspection complete');
  await expect(banner).toContainText('road_segment_01.jpg');
  await banner.getByRole('button', { name: 'Dismiss notification' }).click();
  await expect(banner).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Pothole, 97% confidence' })).toBeVisible();
  await page.getByRole('button', { name: 'Bounding boxes' }).click();
  await expect(page.getByRole('button', { name: 'Pothole, 97% confidence' })).toHaveCount(0);
  await page.getByRole('navigation').getByRole('link', { name: 'Dashboard' }).click();
  await expect(page.locator('.metric-card').first()).toContainText('25');
  await chooseOption(page, 'Model', 'Optimized CNN');
  await chooseOption(page, 'Defect type', 'Pothole');
  await expect(page.locator('.metric-card').first()).not.toContainText('25');
  await page.getByRole('navigation').getByRole('link', { name: 'Detection history' }).click();
  await page.getByLabel('Search by image name').fill('road_segment_01.jpg');
  await expect(page.getByText('1 inspection', { exact: true })).toBeVisible();
  await chooseOption(page, 'Model', 'Optimized CNN');
  await chooseOption(page, 'Defect type', 'Pothole');
  await chooseOption(page, 'Sort by date', 'Oldest first');
  await page.getByRole('link', { name: 'Open road_segment_01.jpg' }).click();
  await page.getByRole('main').getByRole('link', { name: 'Detection history' }).click();
  await expect(page.getByLabel('Search by image name')).toHaveValue('road_segment_01.jpg');
  await expect(page.getByRole('combobox', { name: 'Model', exact: true })).toHaveText('Optimized CNN');
  await expect(page.getByRole('combobox', { name: 'Defect type' })).toHaveText('Pothole');
  await expect(page.getByRole('combobox', { name: 'Sort by date' })).toHaveText('Oldest first');
  await expect(page.getByText('1 inspection', { exact: true })).toBeVisible();
  await page.getByRole('navigation').getByRole('link', { name: 'Notifications' }).click();
  await expect(page.getByRole('link', { name: 'Notifications, 2 unread' })).toBeVisible();
  await page.getByRole('button', { name: 'Mark as read', exact: true }).first().click();
  await expect(page.getByRole('link', { name: 'Notifications, 1 unread' })).toBeVisible();
  await page.getByRole('button', { name: 'Mark all as read' }).click();
  await expect(page.getByRole('link', { name: 'Notifications', exact: true }).first()).toBeVisible();
  await expect(page.getByRole('link', { name: /Notifications, .* unread/ })).toHaveCount(0);
});

test('settings apply across modules; clear pavement succeeds without a notice', async ({ page }) => {
  await enter(page, '/settings');
  await chooseOption(page, 'Default detection model', 'Baseline CNN');
  await chooseOption(page, 'Default device profile', 'Edge Device');
  await page.getByRole('switch').uncheck();
  await page.getByRole('button', { name: 'Save settings' }).click();
  await expect(page.getByText('Settings saved.')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('switch')).not.toBeChecked();
  await page.getByRole('navigation').getByRole('link', { name: 'New detection' }).click();
  await expect(page.getByRole('combobox', { name: 'Detection model' })).toHaveText('Baseline CNN v1.0');
  await page.getByRole('button', { name: 'Clear pavement' }).click();
  await page.getByRole('button', { name: 'Run detection' }).click();
  await expect(page.getByText('No defects recorded.')).toBeVisible();
  await expect(page.getByRole('group', { name: 'Inspection notification' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Notifications, 1 unread' })).toBeVisible();
  await page.getByRole('navigation').getByRole('link', { name: 'Model performance' }).click();
  await expect(page.getByRole('combobox', { name: 'Device profile' })).toHaveText('Edge Device');
  await expect(page.getByText('Benchmark conditions', { exact: true })).toBeVisible();
});

test('image validation, synthetic result and reload without the original upload', async ({ page }) => {
  await enter(page, '/detection/new');
  const input = page.getByLabel('Upload road image');
  await input.setInputFiles({ name: 'note.txt', mimeType: 'text/plain', buffer: Buffer.from('test') });
  await expect(page.getByRole('alert')).toContainText('Choose a JPG');
  await input.setInputFiles('public/images/pothole.jpg');
  await expect(page.getByAltText('Selected road surface')).toBeVisible();
  await page.getByRole('button', { name: 'Remove image' }).click();
  await expect(page.getByRole('button', { name: 'Run detection' })).toBeDisabled();
  await input.setInputFiles('public/images/cracks.jpg');
  await page.getByRole('button', { name: 'Run detection' }).click();
  await expect(page.getByText('The uploaded image was saved without analysis.', { exact: false })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Bounding boxes' })).toHaveCount(0);
  await expect(page.getByAltText('Road surface for this inspection')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Original image unavailable')).toBeVisible();
  await expect(page.getByText('cracks.jpg').first()).toBeVisible();
});

test('benchmark failure and retry, then out-of-order device responses', async ({ page }) => {
  await enter(page, '/models?mock=benchmark-error');
  await expect(page.getByRole('alert')).toContainText('Benchmark results could not be loaded');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { name: 'Benchmark comparison' })).toBeVisible();
  const slowResponse = page.waitForResponse('**/api/benchmarks/edge');
  await chooseOption(page, 'Device profile', 'Edge Device');
  await chooseOption(page, 'Device profile', 'Desktop CPU');
  await expect(page.locator('.benchmark-context')).toContainText('Desktop CPU');
  await slowResponse;
  await expect(page.locator('.benchmark-context')).toContainText('Desktop CPU');
  await expect(page.getByRole('row', { name: /mAP@0.5/ })).toContainText('−2.3 pp');
});

test('empty history and history error can be reproduced independently', async ({ page }) => {
  await enter(page, '/?mock=empty');
  await expect(page.getByText('No inspections in this view')).toBeVisible();
  await page.goto('/?reset=1&mock=history-error');
  await page.getByRole('button', { name: 'Continue with demo account' }).click();
  await expect(page.getByRole('alert')).toContainText('history is temporarily unavailable');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { name: 'Recent inspections' })).toBeVisible();
});

test('dashboard filters support keyboard selection and keep Reset in place', async ({ page }) => {
  await enter(page);
  const period = page.getByRole('combobox', { name: 'Period' });
  const reset = page.getByRole('button', { name: 'Reset', exact: true });
  const total = page.locator('.metric-card').first();
  await expect(total).toContainText('24');
  await expect(reset).toBeVisible();
  await expect(reset).toBeDisabled();
  const initialPosition = await reset.boundingBox();

  await period.press('Enter');
  await expect(page.getByRole('listbox', { name: 'Period' })).toBeVisible();
  await expect(page.getByRole('option', { name: 'Last 30 days' })).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(page.getByRole('option', { name: 'Last 7 days' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(period).toHaveText('Last 7 days');
  await expect(total).not.toContainText('24');
  await expect(reset).toBeEnabled();
  expect(await reset.boundingBox()).toEqual(initialPosition);

  await chooseOption(page, 'Model', 'Optimized CNN');
  await chooseOption(page, 'Model', 'All models');
  await period.press('Enter');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await expect(period).toBeFocused();
  await expect(period).toHaveText('Last 7 days');
  await page.getByRole('link', { name: /^Open .*jpg$/ }).first().click();
  await expect(page.getByRole('heading', { name: 'Inspection details' })).toBeVisible();
  await page.goBack();
  await expect(period).toHaveText('Last 7 days');
  await expect(reset).toBeEnabled();
  await reset.click();
  await expect(period).toHaveText('Last 30 days');
  await expect(reset).toBeDisabled();
  await expect(total).toContainText('24');
  expect(await reset.boundingBox()).toEqual(initialPosition);
});

test('mobile navigation keeps keyboard focus inside and restores it on dismissal', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await enter(page);
  const opener = page.getByRole('button', { name: 'Open navigation' });
  const drawer = page.getByRole('dialog', { name: 'Workspace navigation' });
  const close = drawer.getByRole('button', { name: 'Close navigation' });

  await opener.press('Enter');
  await expect(close).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(drawer.getByRole('link', { name: 'RoadVision dashboard' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await expect(opener).toBeFocused();

  await opener.click();
  await page.mouse.click(360, 300);
  await expect(drawer).toBeHidden();
  await expect(opener).toBeFocused();

  await opener.click();
  await drawer.getByRole('link', { name: 'Detection history' }).click();
  await expect(drawer).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Detection history' })).toBeVisible();
  await expect(page.getByRole('main')).toBeFocused();
});

test('failed image replacement requires a new file or explicit confirmation', async ({ page }) => {
  await enter(page, '/detection/new');
  const input = page.getByLabel('Upload road image');
  const run = page.getByRole('button', { name: 'Run detection' });

  await input.setInputFiles('public/images/pothole.jpg');
  await expect(run).toBeEnabled();
  await input.setInputFiles({ name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('broken PNG') });
  await expect(page.getByRole('alert')).toContainText('The previous image is still selected');
  await expect(page.getByText('pothole.jpg', { exact: true })).toBeVisible();
  await expect(run).toBeDisabled();
  await chooseOption(page, 'Detection model', 'Baseline CNN v1.0');
  await expect(run).toBeDisabled();
  await page.getByRole('button', { name: 'Use previous image' }).click();
  await expect(run).toBeEnabled();

  await input.setInputFiles({ name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('broken PNG') });
  await expect(run).toBeDisabled();
  await input.setInputFiles('public/images/cracks.jpg');
  await expect(run).toBeEnabled();
  await run.click();
  await expect(page.getByRole('heading', { name: 'Inspection details' })).toBeVisible();
  await expect(page.getByText('cracks.jpg').first()).toBeVisible();
});

test('benchmark error and retry apply to the saved device on first load', async ({ page }) => {
  await enter(page, '/settings');
  await chooseOption(page, 'Default device profile', 'Edge Device');
  await page.getByRole('button', { name: 'Save settings' }).click();
  await expect(page.getByText('Settings saved.')).toBeVisible();

  const firstRequest = page.waitForRequest((request) => request.url().includes('/api/benchmarks/'));
  await page.goto('/models?mock=benchmark-error');
  expect(new URL((await firstRequest).url()).pathname).toBe('/api/benchmarks/edge');
  await expect(page.getByRole('combobox', { name: 'Device profile' })).toHaveText('Edge Device');
  await expect(page.getByRole('alert')).toContainText('Benchmark results could not be loaded');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText(/^Edge Device · RoadVision pavement reference set v1/)).toBeVisible();
});

test('large history windows rows and keeps navigation, sorting and filtering over the full dataset', async ({ page }) => {
  await page.goto('/inspections?dataset=performance');
  await page.getByRole('button', { name: 'Continue with demo account' }).click();

  const main = page.getByRole('main');
  const viewport = main.getByRole('region', { name: 'Inspection history rows' });
  const search = main.getByLabel('Search by image name');
  const rowCount = viewport.locator('tbody tr:not([aria-hidden=true])');
  await expect(main.locator('.table-footer')).toHaveText('5000 inspections');
  await expect(viewport.getByRole('table')).toHaveAttribute('aria-rowcount', '5001');
  await expect(viewport.getByRole('link', { name: 'Open road_survey_05000.jpg' })).toBeVisible();
  expect(await rowCount.count()).toBeLessThan(100);

  await viewport.focus();
  await viewport.press('End');
  await expect(viewport.getByRole('link', { name: 'Open road_survey_00001.jpg' })).toBeVisible();
  await chooseOption(page, 'Sort by date', 'Oldest first');
  await expect(main.getByRole('combobox', { name: 'Sort by date' })).toHaveText('Oldest first');
  await expect(viewport.getByRole('link', { name: 'Open road_survey_00001.jpg' })).toBeVisible();

  await search.fill('road_survey_04999.jpg');
  await expect(main.locator('.table-footer')).toHaveText('1 inspection');
  await main.getByRole('link', { name: 'Open road_survey_04999.jpg' }).click();
  await expect(main.getByRole('heading', { name: 'Inspection details' })).toBeVisible();
  await expect(main.getByText('road_survey_04999.jpg', { exact: true }).first()).toBeVisible();
  await main.getByRole('link', { name: 'Detection history' }).click();
  await expect(search).toHaveValue('road_survey_04999.jpg');
  await expect(main.getByRole('combobox', { name: 'Sort by date' })).toHaveText('Oldest first');

  await main.getByRole('button', { name: 'Clear', exact: true }).click();
  await chooseOption(page, 'Model', 'Optimized CNN');
  await expect(main.locator('.table-footer')).toHaveText('2500 inspections');
  await search.fill('a-file-that-does-not-exist.jpg');
  await expect(main.getByText('No inspections found')).toBeVisible();

  await page.goto('/inspections?dataset=standard');
  await page.getByRole('button', { name: 'Continue with demo account' }).click();
  await expect(main.locator('.table-footer')).toHaveText('24 inspections');
});

test('typing immediately after Clear searches across all models', async ({ page }) => {
  await enter(page, '/inspections?dataset=performance&model=optimized&view=review');

  const main = page.getByRole('main');
  const filename = 'road_survey_00001.jpg';
  const search = main.getByRole('textbox', { name: 'Search by image name' });
  await expect(main.locator('.table-footer')).toHaveText('2500 inspections');

  // Deliver both interactions before React commits the query change from Clear.
  await search.evaluate((input, value) => {
    const clear = input.closest('.history-filters')!.querySelector<HTMLButtonElement>('.reset-filter')!;
    clear.click();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }, filename);

  await expect(main.getByRole('combobox', { name: 'Model', exact: true })).toHaveText('All models');
  await expect(search).toHaveValue(filename);
  await expect(main.locator('.table-footer')).toHaveText('1 inspection');
  await expect(main.getByRole('link', { name: `Open ${filename}` })).toBeVisible();
  expect(Object.fromEntries(new URL(page.url()).searchParams)).toEqual({ q: filename, view: 'review' });
});
