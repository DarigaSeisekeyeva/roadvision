import { getResponse } from 'msw';
import { setupWorker } from 'msw/browser';
import { createApi } from '../shared/api';
import { handlers } from './handlers';
import { configureMock } from './database';

export async function startMockApi() {
  configureMock();
  await setupWorker(...handlers).start({ onUnhandledRequest: 'bypass', quiet: true });

  return createApi(async (path, init) => {
    const request = new Request(new URL(path, window.location.origin), init);
    const response = await fetch(request.clone());
    const contentType = response.headers.get('content-type');
    // A static host can return the app shell or a bare 404 when the worker misses an API request.
    const appShell = response.ok && contentType?.startsWith('text/html');
    const missingRoute = response.status === 404 && !contentType;
    if (!appShell && !missingRoute) return response;
    request.signal.throwIfAborted();
    return await getResponse(handlers, request) ?? response;
  });
}
