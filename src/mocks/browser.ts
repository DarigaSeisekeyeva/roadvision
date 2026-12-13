import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';
import { configureMock } from './database';

export async function startMockApi() {
  configureMock();
  await setupWorker(...handlers).start({ onUnhandledRequest: 'bypass', quiet: true });
}
