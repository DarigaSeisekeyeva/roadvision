import { combineReducers, configureStore, createListenerMiddleware } from '@reduxjs/toolkit';
import { api } from '../shared/api';
import type { RoadVisionApi } from '../shared/api';
import { authReducer, signOut } from '../features/auth/state';
import { detectionReducer, runInspection } from '../features/detection/state';
import { performanceReducer } from '../features/model-performance/state';
import { addNotification, notificationsReducer } from '../features/notifications/state';
import { settingsReducer } from '../features/settings/state';

const reducer = combineReducers({
  auth: authReducer, detection: detectionReducer, performance: performanceReducer,
  notifications: notificationsReducer, settings: settingsReducer,
});

export function createStore(client: RoadVisionApi = api) {
  const listener = createListenerMiddleware();
  listener.startListening({
    actionCreator: runInspection.fulfilled,
    effect: (action, context) => {
      if (action.payload.notification) context.dispatch(addNotification(action.payload.notification));
    },
  });
  return configureStore({
    reducer: (state: ReturnType<typeof reducer> | undefined, action) => {
      if (signOut.fulfilled.match(action)) return reducer(undefined, action);
      // Requests in flight during logout may finish after the workspace state has been cleared.
      if (state && !state.auth.session.data && !action.type.startsWith('auth/')) return state;
      return reducer(state, action);
    },
    middleware: (getDefault) => getDefault({ thunk: { extraArgument: client } }).prepend(listener.middleware),
  });
}
type AppStore = ReturnType<typeof createStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
