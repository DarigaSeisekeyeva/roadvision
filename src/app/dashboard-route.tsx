import type { ComponentProps } from 'react';
import { DashboardScreen } from '../features/analytics/screen';
import { InspectionTable } from '../features/detection/table';

type DashboardRouteProps = Omit<ComponentProps<typeof DashboardScreen>, 'renderTable'>;

export default function DashboardRoute(props: DashboardRouteProps) {
  return <DashboardScreen {...props} renderTable={(rows) => <InspectionTable rows={rows} />} />;
}
