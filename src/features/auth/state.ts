import { createSlice } from '@reduxjs/toolkit';
import { createApiThunk, failed, idle, loading, ready, resource } from '../../shared/async';
import type { ProfileUpdate, User } from '../../shared/domain';

export const restoreSession = createApiThunk('auth/restore', (_, api) => api.extra.session(api.signal));
export const signIn = createApiThunk('auth/signIn', (credentials: { email: string; password: string }, api) => api.extra.login(credentials, api.signal));
export const signOut = createApiThunk('auth/signOut', (_, api) => api.extra.logout(api.signal));
export const updateProfile = createApiThunk('auth/updateProfile', (update: ProfileUpdate, api) => api.extra.profile(update, api.signal));

const initial = { session: resource<User | null>(null), signIn: idle(), signOut: idle(), profile: idle() };
const auth = createSlice({
  name: 'auth',
  initialState: initial,
  reducers: {},
  extraReducers: (builder) => builder
    .addCase(restoreSession.pending, (state) => { Object.assign(state.session, loading()); })
    .addCase(restoreSession.fulfilled, (state, action) => { state.session = { status: 'ready', data: action.payload }; })
    .addCase(restoreSession.rejected, (state, action) => { Object.assign(state.session, failed(action.error.message)); })
    .addCase(signIn.pending, (state) => { state.signIn = loading(); })
    .addCase(signIn.fulfilled, (state, action) => {
      state.signIn = ready(); state.session = { status: 'ready', data: action.payload };
    })
    .addCase(signIn.rejected, (state, action) => { state.signIn = failed(action.error.message); })
    .addCase(signOut.pending, (state) => { state.signOut = loading(); })
    .addCase(signOut.fulfilled, () => ({ ...initial, session: { status: 'ready', data: null } }))
    .addCase(signOut.rejected, (state, action) => { state.signOut = failed(action.error.message); })
    .addCase(updateProfile.pending, (state) => { state.profile = loading(); })
    .addCase(updateProfile.fulfilled, (state, action) => { state.session.data = action.payload; state.profile = ready(); })
    .addCase(updateProfile.rejected, (state, action) => { state.profile = failed(action.error.message); }),
});
export const authReducer = auth.reducer;
