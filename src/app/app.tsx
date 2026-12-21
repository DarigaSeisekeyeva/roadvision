import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../shared/hooks';
import { StatusCard } from '../shared/ui';
import type { User } from '../shared/domain';
import { ProfileScreen, SignInScreen } from '../features/auth/screens';
import { restoreSession, signOut } from '../features/auth/state';
import { clearImages } from '../features/detection/image';
import { inspectionSelectors, loadInspections } from '../features/detection/state';
import { loadDevices, loadModels } from '../features/model-performance/state';
import { loadNotifications, notificationSelectors } from '../features/notifications/state';
import { loadSettings } from '../features/settings/state';
import { Layout } from './layout';

const DashboardScreen = lazy(() => import('./dashboard-route'));
const DetailsScreen = lazy(() => import('../features/detection/details-screen').then((module) => ({ default: module.DetailsScreen })));
const HistoryScreen = lazy(() => import('../features/detection/history-screen').then((module) => ({ default: module.HistoryScreen })));
const NewDetectionScreen = lazy(() => import('../features/detection/new-screen').then((module) => ({ default: module.NewDetectionScreen })));
const PerformanceScreen = lazy(() => import('../features/model-performance/screen').then((module) => ({ default: module.PerformanceScreen })));
const NotificationsScreen = lazy(() => import('../features/notifications/screen').then((module) => ({ default: module.NotificationsScreen })));
const SettingsScreen = lazy(() => import('../features/settings/screen').then((module) => ({ default: module.SettingsScreen })));

export function App() {
  const dispatch = useAppDispatch();
  const session = useAppSelector((state) => state.auth.session);
  const location = useLocation();
  useEffect(() => {
    if (session.status === 'idle') void dispatch(restoreSession());
  }, [dispatch, session.status]);

  if (session.status !== 'ready') return <main className="launch-state"><StatusCard operation={session} onRetry={() => void dispatch(restoreSession())} pending="Opening RoadVision…" /></main>;
  if (!session.data) {
    return location.pathname === '/sign-in' ? <SignInScreen /> : <Navigate to="/sign-in" replace state={{ from: location.pathname + location.search + location.hash }} />;
  }
  if (location.pathname === '/sign-in') {
    const target = (location.state as { from?: string } | null)?.from;
    return <Navigate replace to={target && target !== '/sign-in' ? target : '/'} />;
  }
  return <Workspace user={session.data} />;
}

function Workspace({ user }: { user: User }) {
  const dispatch = useAppDispatch();
  const logout = useAppSelector((state) => state.auth.signOut);
  const inspections = useAppSelector(inspectionSelectors.selectAll);
  const history = useAppSelector((state) => state.detection.history);
  const { models, devices } = useAppSelector((state) => state.performance);
  const settings = useAppSelector((state) => state.settings.preferences);
  const notifications = useAppSelector(notificationSelectors.selectAll);
  const noticeStatus = useAppSelector((state) => state.notifications.list.status);
  useEffect(() => {
    if (history.status === 'idle') void dispatch(loadInspections());
    if (models.status === 'idle') void dispatch(loadModels());
    if (devices.status === 'idle') void dispatch(loadDevices());
    if (settings.status === 'idle') void dispatch(loadSettings());
    if (noticeStatus === 'idle') void dispatch(loadNotifications());
  }, [dispatch, history.status, models.status, devices.status, settings.status, noticeStatus]);

  const logoutNow = async () => {
    const result = await dispatch(signOut());
    if (signOut.fulfilled.match(result)) clearImages();
  };

  return <Layout user={user} unread={notifications.filter((notice) => !notice.read).length} logout={logout} onLogout={() => void logoutNow()}>
    <Suspense fallback={<StatusCard operation={{ status: 'loading' }} pending="Loading page…" />}>
      <Routes>
        <Route path="/" element={<DashboardScreen inspections={inspections} models={models.data} history={history}
          retry={() => void dispatch(loadInspections())} />} />
        <Route path="/detection/new" element={<NewDetectionScreen modelCatalog={models} defaultModelId={settings.data?.defaultModelId} retryModels={() => void dispatch(loadModels())} />} />
        <Route path="/inspections" element={<HistoryScreen models={models.data} />} />
        <Route path="/inspections/:id" element={<DetailsScreen />} />
        <Route path="/models" element={<PerformanceScreen preferences={settings} />} />
        <Route path="/notifications" element={<NotificationsScreen />} />
        <Route path="/profile" element={<ProfileScreen user={user} />} />
        <Route path="/settings" element={<SettingsScreen models={models} devices={devices} retryModels={() => void dispatch(loadModels())} retryDevices={() => void dispatch(loadDevices())} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  </Layout>;
}
