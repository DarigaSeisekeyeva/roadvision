import { createSlice } from '@reduxjs/toolkit';
import { createApiThunk, failed, loading, ready, resource } from '../../shared/async';
import type { Resource } from '../../shared/async';
import type { Benchmark, Device, Model } from '../../shared/domain';

export const loadModels = createApiThunk('models/catalog', (_, api) => api.extra.models(api.signal));
export const loadDevices = createApiThunk('models/devices', (_, api) => api.extra.devices(api.signal));
export const loadBenchmark = createApiThunk('models/benchmark', (deviceId: string, api) => api.extra.benchmark(deviceId, api.signal));

type BenchmarkResource = Resource<Benchmark | null> & { requestId?: string };
const initial = {
  models: resource<Model[]>([]),
  devices: resource<Device[]>([]),
  benchmarks: {} as Record<string, BenchmarkResource | undefined>,
};

const performance = createSlice({
  name: 'performance', initialState: initial,
  reducers: {},
  extraReducers: (builder) => builder
    .addCase(loadModels.pending, (state) => { state.models = { ...state.models, ...loading() }; })
    .addCase(loadModels.fulfilled, (state, action) => { state.models = { ...ready(), data: action.payload }; })
    .addCase(loadModels.rejected, (state, action) => { state.models = { ...state.models, ...failed(action.error.message) }; })
    .addCase(loadDevices.pending, (state) => { state.devices = { ...state.devices, ...loading() }; })
    .addCase(loadDevices.fulfilled, (state, action) => { state.devices = { ...ready(), data: action.payload }; })
    .addCase(loadDevices.rejected, (state, action) => { state.devices = { ...state.devices, ...failed(action.error.message) }; })
    .addCase(loadBenchmark.pending, (state, action) => {
      state.benchmarks[action.meta.arg] = { ...loading(), data: null, requestId: action.meta.requestId };
    })
    .addCase(loadBenchmark.fulfilled, (state, action) => {
      if (state.benchmarks[action.meta.arg]?.requestId !== action.meta.requestId) return;
      state.benchmarks[action.meta.arg] = { ...ready(), data: action.payload };
    })
    .addCase(loadBenchmark.rejected, (state, action) => {
      if (state.benchmarks[action.meta.arg]?.requestId !== action.meta.requestId) return;
      state.benchmarks[action.meta.arg] = { ...failed(action.error.message), data: null };
    }),
});
export const performanceReducer = performance.reducer;
