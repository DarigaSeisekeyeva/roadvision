import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

async function enter(page: Page, path = '/') {
  await page.goto(path);
  await page.getByRole('button', { name: 'Continue with demo account' }).click();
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
  await page.getByLabel('Display name').fill('Taylor Researcher');
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByText('Profile saved.')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Display name')).toHaveValue('Taylor Researcher');
  await page.getByRole('button', { name: 'Account options' }).click();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/sign-in/);
  await page.goto('/models');
  await expect(page).toHaveURL(/sign-in/);
});

test('demo detection retries, shows aligned boxes and updates history, analytics and notices once', async ({ page }) => {
  await enter(page, '/?mock=detection-error');
  await expect(page.getByText('24', { exact: true }).first()).toBeVisible();
  await page.getByRole('link', { name: 'New detection' }).first().click();
  await page.getByRole('button', { name: 'Pothole segment' }).click();
  await page.getByRole('button', { name: 'Run detection' }).click();
  await expect(page.getByRole('button', { name: 'Processing image' })).toBeDisabled();
  await expect(page.getByRole('alert')).toContainText('simulated detection service');
  await page.getByRole('button', { name: 'Retry detection' }).click();
  await expect(page.getByRole('heading', { name: 'Inspection details' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pothole, 97% confidence' })).toBeVisible();
  await page.getByRole('button', { name: 'Bounding boxes' }).click();
  await expect(page.getByRole('button', { name: 'Pothole, 97% confidence' })).toHaveCount(0);
  await page.getByRole('navigation').getByRole('link', { name: 'Dashboard' }).click();
  await expect(page.locator('.metric-card').first()).toContainText('25');
  await page.getByLabel('Model', { exact: true }).selectOption('optimized');
  await page.getByLabel('Defect type', { exact: true }).selectOption('pothole');
  await expect(page.locator('.metric-card').first()).not.toContainText('25');
  await page.getByRole('navigation').getByRole('link', { name: 'Detection history' }).click();
  await page.getByLabel('Search by image name').fill('road_segment_01.jpg');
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
  await page.getByLabel('Default detection model').selectOption('baseline');
  await page.getByLabel('Default device profile').selectOption('edge');
  await page.getByRole('switch').uncheck();
  await page.getByRole('button', { name: 'Save settings' }).click();
  await expect(page.getByText('Settings saved.')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('switch')).not.toBeChecked();
  await page.getByRole('navigation').getByRole('link', { name: 'New detection' }).click();
  await expect(page.getByLabel('Detection model')).toHaveValue('baseline');
  await page.getByRole('button', { name: 'Clear pavement' }).click();
  await page.getByRole('button', { name: 'Run detection' }).click();
  await expect(page.getByText('No defects in this simulated result.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Notifications, 1 unread' })).toBeVisible();
  await page.getByRole('navigation').getByRole('link', { name: 'Model performance' }).click();
  await expect(page.getByLabel('Device profile', { exact: true })).toHaveValue('edge');
  await expect(page.getByText('Simulated benchmark conditions')).toBeVisible();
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
  await expect(page.getByText('Synthetic results for illustration only.', { exact: false })).toBeVisible();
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
  const device = page.getByLabel('Device profile', { exact: true });
  const slowResponse = page.waitForResponse('**/api/benchmarks/edge');
  await device.selectOption('edge');
  await device.selectOption('desktop');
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
