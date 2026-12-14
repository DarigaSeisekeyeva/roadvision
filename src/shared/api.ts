import type { Benchmark, DetectionRequest, DetectionResponse, Device, Inspection, Model, Notice, ProfileUpdate, Sample, User, UserSettings } from './domain';

type Method = 'GET' | 'POST' | 'PATCH';
type Transport = (path: string, init: RequestInit) => Promise<Response>;

export interface RoadVisionApi {
  session(signal: AbortSignal): Promise<User | null>;
  login(credentials: { email: string; password: string }, signal: AbortSignal): Promise<User>;
  logout(signal: AbortSignal): Promise<null>;
  profile(update: ProfileUpdate, signal: AbortSignal): Promise<User>;
  models(signal: AbortSignal): Promise<Model[]>;
  devices(signal: AbortSignal): Promise<Device[]>;
  samples(signal: AbortSignal): Promise<Sample[]>;
  inspections(signal: AbortSignal): Promise<Inspection[]>;
  inspection(id: string, signal: AbortSignal): Promise<Inspection>;
  detect(payload: DetectionRequest, signal: AbortSignal): Promise<DetectionResponse>;
  benchmark(deviceId: string, signal: AbortSignal): Promise<Benchmark>;
  settings(signal: AbortSignal): Promise<UserSettings>;
  saveSettings(settings: UserSettings, signal: AbortSignal): Promise<UserSettings>;
  notifications(signal: AbortSignal): Promise<Notice[]>;
  markRead(id: string | null, signal: AbortSignal): Promise<Notice[]>;
}

export function createApi(send: Transport = (path, init) => fetch(path, init)): RoadVisionApi {
  async function request<T>(path: string, signal: AbortSignal, method: Method = 'GET', data?: unknown): Promise<T> {
    const headers = new Headers({ Accept: 'application/json' });
    if (data !== undefined) headers.set('Content-Type', 'application/json');
    const response = await send(`/api${path}`, {
      method,
      signal,
      credentials: 'same-origin',
      headers,
      body: data === undefined ? undefined : JSON.stringify(data),
    });
    if (!response.ok) {
      const body = await response.json().catch(() => null) as { message?: string } | null;
      signal.throwIfAborted();
      throw new Error(body?.message ?? `The request could not be completed (${response.status}).`);
    }
    try {
      return await response.json() as T;
    } catch {
      signal.throwIfAborted();
      throw new Error('The server returned an unreadable response. Please try again.');
    }
  }

  return {
    session: (signal) => request('/session', signal),
    login: (data, signal) => request('/session', signal, 'POST', data),
    logout: (signal) => request('/session/end', signal, 'POST'),
    profile: (update, signal) => request('/profile', signal, 'PATCH', update),
    models: (signal) => request('/models', signal),
    devices: (signal) => request('/devices', signal),
    samples: (signal) => request('/samples', signal),
    inspections: (signal) => request('/inspections', signal),
    inspection: (id, signal) => request(`/inspections/${encodeURIComponent(id)}`, signal),
    detect: (data, signal) => request('/inspections', signal, 'POST', data),
    benchmark: (id, signal) => request(`/benchmarks/${encodeURIComponent(id)}`, signal),
    settings: (signal) => request('/settings', signal),
    saveSettings: (data, signal) => request('/settings', signal, 'PATCH', data),
    notifications: (signal) => request('/notifications', signal),
    markRead: (id, signal) => request('/notifications/read', signal, 'PATCH', { id }),
  };
}

export const api = createApi();
