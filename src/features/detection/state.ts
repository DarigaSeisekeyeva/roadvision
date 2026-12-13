import { createEntityAdapter, createSlice } from '@reduxjs/toolkit';
import { createApiThunk, failed, idle, loading, ready, resource } from '../../shared/async';
import type { Operation } from '../../shared/async';
import type { DetectionRequest, Inspection, Sample } from '../../shared/domain';

export const loadInspections = createApiThunk('detection/history', (_, api) => api.extra.inspections(api.signal));
export const loadInspection = createApiThunk('detection/detail', (id: string, api) => api.extra.inspection(id, api.signal));
export const loadSamples = createApiThunk('detection/samples', (_, api) => api.extra.samples(api.signal));
export const runInspection = createApiThunk('detection/run', (payload: DetectionRequest, api) => api.extra.detect(payload, api.signal), {
  condition: (_, { getState }) => (getState() as { detection: DetectionState }).detection.run.status !== 'loading',
});

const inspections = createEntityAdapter<Inspection>({
  sortComparer: (first, second) => second.createdAt.localeCompare(first.createdAt),
});
const initial = inspections.getInitialState({
  history: idle(),
  details: {} as Record<string, Operation | undefined>,
  samples: resource<Sample[]>([]),
  run: idle(),
});
type DetectionState = typeof initial;

const detection = createSlice({
  name: 'detection', initialState: initial,
  reducers: {
    clearRunFeedback: (state) => { if (state.run.status !== 'loading') state.run = idle(); },
  },
  extraReducers: (builder) => builder
    .addCase(loadInspections.pending, (state) => { state.history = loading(); })
    .addCase(loadInspections.fulfilled, (state, action) => {
      inspections.upsertMany(state, action.payload);
      state.history = ready();
    })
    .addCase(loadInspections.rejected, (state, action) => { state.history = failed(action.error.message); })
    .addCase(loadInspection.pending, (state, action) => { state.details[action.meta.arg] = loading(); })
    .addCase(loadInspection.fulfilled, (state, action) => {
      inspections.upsertOne(state, action.payload);
      state.details[action.meta.arg] = ready();
    })
    .addCase(loadInspection.rejected, (state, action) => { state.details[action.meta.arg] = failed(action.error.message); })
    .addCase(loadSamples.pending, (state) => { state.samples = { ...state.samples, ...loading() }; })
    .addCase(loadSamples.fulfilled, (state, action) => { state.samples = { ...ready(), data: action.payload }; })
    .addCase(loadSamples.rejected, (state, action) => { state.samples = { ...state.samples, ...failed(action.error.message) }; })
    .addCase(runInspection.pending, (state) => { state.run = loading(); })
    .addCase(runInspection.fulfilled, (state, action) => {
      inspections.upsertOne(state, action.payload.inspection);
      state.run = ready();
    })
    .addCase(runInspection.rejected, (state, action) => { state.run = failed(action.error.message); }),
});
export const detectionReducer = detection.reducer;
export const { clearRunFeedback } = detection.actions;
export const inspectionSelectors = inspections.getSelectors((state: { detection: DetectionState }) => state.detection);
