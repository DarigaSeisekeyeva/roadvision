import { expect, it, vi } from 'vitest';
import { createStore } from '../src/app/store';
import { signIn } from '../src/features/auth/state';
import { loadBenchmark } from '../src/features/model-performance/state';
import { api } from '../src/shared/api';
import type { Benchmark } from '../src/shared/domain';

function data(deviceId: string, dataset: string): Benchmark {
  return { deviceId, dataset, inputSize: '640 × 640 px', evaluation: 'mAP', results: [] };
}

it('indexes responses by device and protects the same device against stale request IDs', async () => {
  let releaseOlder: (result: Benchmark) => void = () => undefined;
  const older = new Promise<Benchmark>((resolve) => { releaseOlder = resolve; });
  const benchmark = vi.fn()
    .mockReturnValueOnce(older)
    .mockResolvedValueOnce(data('desktop', 'desktop dataset'))
    .mockResolvedValueOnce(data('edge', 'latest edge dataset'));
  const store = createStore({
    ...api, benchmark, login: async () => ({ id: 'researcher', name: 'Alex', email: 'demo@example.com', role: 'Researcher' }),
  });
  await store.dispatch(signIn({ email: 'demo@example.com', password: 'demo' }));
  const pending = store.dispatch(loadBenchmark('edge'));
  await store.dispatch(loadBenchmark('desktop'));
  await store.dispatch(loadBenchmark('edge'));
  releaseOlder(data('edge', 'stale edge dataset'));
  await pending;
  const resources = store.getState().performance.benchmarks;
  expect(resources.edge?.data?.dataset).toBe('latest edge dataset');
  expect(resources.desktop?.data?.dataset).toBe('desktop dataset');
});
