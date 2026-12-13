import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../shared/hooks';
import { StatusCard } from '../shared/ui';
import type { User } from '../shared/domain';
import { DashboardScreen } from '../features/analytics/screen';
import { ProfileScreen, SignInScreen } from '../features/auth/screens';
import { restoreSession, signOut } from '../features/auth/state';
import { DetailsScreen } from '../features/detection/details-screen';
import { HistoryScreen } from '../features/detection/history-screen';
import { clearImages } from '../features/detection/image';
import { NewDetectionScreen } from '../features/detection/new-screen';
import { inspectionSelectors, loadInspections } from '../features/detection/state';
import { InspectionTable } from '../features/detection/table';
import { loadDevices, loadModels } from '../features/model-performance/state';
import { PerformanceScreen } from '../features/model-performance/screen';
import { NotificationsScreen } from '../features/notifications/screen';
import { loadNotifications, notificationSelectors } from '../features/notifications/state';
import { SettingsScreen } from '../features/settings/screen';
import { loadSettings } from '../features/settings/state';
import { Layout } from './layout';

export function App() {
  const dispatch = useAppDispatch();
  const session = useAppSelector((state) => state.auth.session);
  const location = useLocation();
  useEffect(() => {
    if (session.status === 'idle') void dispatch(restoreSession());
  }, [dispatch, session.status]);

  if (session.status !== 'ready') return <main className="launch-state"><StatusCard operation={session} onRetry={() => void dispatch(restoreSession())} pending="Opening RoadVision…" /></main>;
  if (!session.data) {
    return location.pathname === '/sign-in' ? <SignInScreen /> : <Navigate to="/sign-in" replace state={{ from: location.pathname }} />;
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
    <Routes>
      <Route path="/" element={<DashboardScreen user={user} inspections={inspections} models={models.data} history={history}
        retry={() => void dispatch(loadInspections())} renderTable={(rows) => <InspectionTable rows={rows} />} />} />
      <Route path="/detection/new" element={<NewDetectionScreen modelCatalog={models} defaultModelId={settings.data?.defaultModelId} retryModels={() => void dispatch(loadModels())} />} />
      <Route path="/inspections" element={<HistoryScreen models={models.data} />} />
      <Route path="/inspections/:id" element={<DetailsScreen />} />
      <Route path="/models" element={<PerformanceScreen defaultDeviceId={settings.data?.defaultDeviceId} />} />
      <Route path="/notifications" element={<NotificationsScreen />} />
      <Route path="/profile" element={<ProfileScreen user={user} />} />
      <Route path="/settings" element={<SettingsScreen models={models} devices={devices} retryModels={() => void dispatch(loadModels())} retryDevices={() => void dispatch(loadDevices())} />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </Layout>;
}
