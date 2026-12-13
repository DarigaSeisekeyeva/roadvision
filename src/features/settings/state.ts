import { createSlice } from '@reduxjs/toolkit';
import { createApiThunk, failed, idle, loading, ready, resource } from '../../shared/async';
import type { UserSettings } from '../../shared/domain';

export const loadSettings = createApiThunk('settings/load', (_, api) => api.extra.settings(api.signal));
export const saveSettings = createApiThunk('settings/save', (settings: UserSettings, api) => api.extra.saveSettings(settings, api.signal));
const initial = { preferences: resource<UserSettings | null>(null), save: idle() };
const settings = createSlice({
  name: 'settings', initialState: initial, reducers: {},
  extraReducers: (builder) => builder
    .addCase(loadSettings.pending, (state) => { state.preferences = { ...state.preferences, ...loading() }; })
    .addCase(loadSettings.fulfilled, (state, action) => { state.preferences = { ...ready(), data: action.payload }; })
    .addCase(loadSettings.rejected, (state, action) => { state.preferences = { ...state.preferences, ...failed(action.error.message) }; })
    .addCase(saveSettings.pending, (state) => { state.save = loading(); })
    .addCase(saveSettings.fulfilled, (state, action) => { state.preferences.data = action.payload; state.save = ready(); })
    .addCase(saveSettings.rejected, (state, action) => { state.save = failed(action.error.message); }),
});
export const settingsReducer = settings.reducer;
