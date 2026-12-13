import { createEntityAdapter, createSlice } from '@reduxjs/toolkit';
import { createApiThunk, failed, idle, loading, ready } from '../../shared/async';
import type { Notice } from '../../shared/domain';

export const loadNotifications = createApiThunk('notifications/list', (_, api) => api.extra.notifications(api.signal));
export const markNotificationsRead = createApiThunk('notifications/read', (id: string | null, api) => api.extra.markRead(id, api.signal));
const notices = createEntityAdapter<Notice>({ sortComparer: (first, second) => second.createdAt.localeCompare(first.createdAt) });
const initial = notices.getInitialState({ list: idle(), mark: idle() });
const notifications = createSlice({
  name: 'notifications', initialState: initial,
  reducers: { addNotification: (state, action: { payload: Notice }) => { notices.addOne(state, action.payload); } },
  extraReducers: (builder) => builder
    .addCase(loadNotifications.pending, (state) => { state.list = loading(); })
    .addCase(loadNotifications.fulfilled, (state, action) => {
      notices.addMany(state, action.payload);
      state.list = ready();
    })
    .addCase(loadNotifications.rejected, (state, action) => { state.list = failed(action.error.message); })
    .addCase(markNotificationsRead.pending, (state) => { state.mark = loading(); })
    .addCase(markNotificationsRead.fulfilled, (state, action) => {
      for (const notice of action.payload) {
        if (notice.read || !state.entities[notice.id]) notices.upsertOne(state, notice);
      }
      state.mark = ready();
    })
    .addCase(markNotificationsRead.rejected, (state, action) => { state.mark = failed(action.error.message); }),
});
export const notificationsReducer = notifications.reducer;
export const { addNotification } = notifications.actions;
export const notificationSelectors = notices.getSelectors((state: { notifications: typeof initial }) => state.notifications);
