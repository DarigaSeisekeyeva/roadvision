import { delay, http, HttpResponse } from 'msw';
import { demoCredentials } from '../shared/domain';
import type { DetectionRequest, DetectionResponse, ProfileUpdate, UserSettings } from '../shared/domain';
import { benchmarkFor, devices, makeInspection, models, samples } from './fixtures';
import { currentScenario, readDatabase, writeDatabase } from './database';

const consumedFailures = new Set<string>();
const error = (message: string, status: number) => HttpResponse.json({ message }, { status });
const failOnce = (scenario: string) => {
  if (currentScenario() !== scenario || consumedFailures.has(scenario)) return false;
  consumedFailures.add(scenario);
  return true;
};
const pause = (milliseconds = 300) => delay(currentScenario() === 'slow' ? 2600 : milliseconds);

export const handlers = [
  http.get('/api/session', async () => {
    await pause(150);
    const db = readDatabase();
    return HttpResponse.json(db.active ? db.profile : null);
  }),
  http.post('/api/session', async ({ request }) => {
    const body = await request.json() as typeof demoCredentials;
    await pause(400);
    if (body.email.trim().toLowerCase() !== demoCredentials.email || body.password !== demoCredentials.password) {
      return error('Email or password is incorrect.', 401);
    }
    const db = readDatabase();
    writeDatabase({ ...db, active: true });
    return HttpResponse.json(db.profile);
  }),
  http.post('/api/session/end', async () => {
    await pause(180);
    writeDatabase({ ...readDatabase(), active: false });
    return HttpResponse.json(null);
  }),
  http.get('/api/profile', async () => {
    await pause();
    return HttpResponse.json(readDatabase().profile);
  }),
  http.patch('/api/profile', async ({ request }) => {
    const { name, avatarUrl } = await request.json() as ProfileUpdate;
    await pause();
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 60) return error('Enter a name between 2 and 60 characters.', 400);
    if (avatarUrl != null && (typeof avatarUrl !== 'string' || avatarUrl.length > 200_000 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(avatarUrl))) {
      return error('The profile photo is invalid.', 400);
    }
    const db = readDatabase();
    if (!db.active) return error('Sign in before updating your profile.', 401);
    const profile = { ...db.profile, name: name.trim(), avatarUrl: avatarUrl === undefined ? db.profile.avatarUrl : avatarUrl };
    writeDatabase({ ...db, profile });
    return HttpResponse.json(profile);
  }),
  http.get('/api/models', async () => { await pause(); return HttpResponse.json(models); }),
  http.get('/api/devices', async () => { await pause(); return HttpResponse.json(devices); }),
  http.get('/api/samples', async () => { await pause(); return HttpResponse.json(samples); }),
  http.get('/api/inspections', async () => {
    await pause(520);
    if (failOnce('history-error')) return error('Inspection history is temporarily unavailable.', 503);
    return HttpResponse.json(readDatabase().inspections);
  }),
  http.get('/api/inspections/:id', async ({ params }) => {
    await pause();
    const inspection = readDatabase().inspections.find((item) => item.id === params.id);
    return inspection ? HttpResponse.json(inspection) : error('This inspection could not be found.', 404);
  }),
  http.post('/api/inspections', async ({ request }) => {
    const payload = await request.json() as DetectionRequest;
    await pause(1150);
    if (request.signal.aborted) return error('The inspection was cancelled.', 408);
    const db = readDatabase();
    if (!db.active) return error('Sign in before running an inspection.', 401);
    const existing = db.inspections.find((inspection) => inspection.id === payload.operationId);
    if (existing) return HttpResponse.json({ inspection: existing, notification: db.notifications.find((notice) => notice.inspectionId === existing.id) });
    if (failOnce('detection-error')) return error('The detection service did not respond. Run detection again to retry.', 503);
    const model = models.find((item) => item.id === payload.modelId);
    if (!model || !payload.filename || !payload.operationId || (payload.sampleId && !samples.some((item) => item.id === payload.sampleId))) {
      return error('Select an image and an available model.', 400);
    }
    const inspection = makeInspection(payload, model);
    const notification = db.settings.detectionNotifications ? {
      id: `notice-${inspection.id}`, title: 'Inspection complete',
      description: `${inspection.filename} · ${inspection.defects.length} ${inspection.defects.length === 1 ? 'defect' : 'defects'}`,
      createdAt: inspection.createdAt, inspectionId: inspection.id, read: false,
    } : undefined;
    db.inspections.push(inspection);
    if (notification) db.notifications.unshift(notification);
    writeDatabase(db);
    return HttpResponse.json({ inspection, notification } satisfies DetectionResponse, { status: 201 });
  }),
  http.get('/api/benchmarks/:deviceId', async ({ params }) => {
    const deviceId = String(params.deviceId);
    if (!devices.some((device) => device.id === deviceId)) return error('This device profile is unavailable.', 404);
    await pause(deviceId === 'edge' ? 1150 : 420);
    if (failOnce('benchmark-error')) return error('Benchmark results could not be loaded.', 503);
    const data = benchmarkFor(deviceId);
    return HttpResponse.json(currentScenario() === 'no-benchmark' ? { ...data, results: [] } : data);
  }),
  http.get('/api/settings', async () => { await pause(); return HttpResponse.json(readDatabase().settings); }),
  http.patch('/api/settings', async ({ request }) => {
    const settings = await request.json() as UserSettings;
    await pause();
    if (!models.some((item) => item.id === settings.defaultModelId) || !devices.some((item) => item.id === settings.defaultDeviceId) ||
        typeof settings.detectionNotifications !== 'boolean') return error('Choose an available default model and device.', 400);
    const db = readDatabase();
    if (!db.active) return error('Sign in before updating settings.', 401);
    writeDatabase({ ...db, settings });
    return HttpResponse.json(settings);
  }),
  http.get('/api/notifications', async () => { await pause(); return HttpResponse.json(readDatabase().notifications); }),
  http.patch('/api/notifications/read', async ({ request }) => {
    const { id } = await request.json() as { id: string | null };
    await pause();
    const db = readDatabase();
    if (!db.active) return error('Sign in before updating notifications.', 401);
    db.notifications = db.notifications.map((notice) => id === null || notice.id === id ? { ...notice, read: true } : notice);
    writeDatabase(db);
    return HttpResponse.json(db.notifications);
  }),
];
