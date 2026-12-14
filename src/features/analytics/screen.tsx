import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { ArrowRight, Crosshair, ListChecks, Plus, RotateCcw, Timer, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { defectEntries } from '../../shared/domain';
import type { Inspection, Model } from '../../shared/domain';
import type { Operation } from '../../shared/async';
import { useFilterParams } from '../../shared/filter-params';
import { Select } from '../../shared/select';
import { EmptyCard, PageHeading, StatusCard } from '../../shared/ui';
import { defaultFilters, selectAnalytics } from './selectors';
import type { AnalyticsFilters } from './selectors';
type Stats = ReturnType<typeof selectAnalytics>;

const periodOptions = [
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
  { value: 'all', label: 'All time' },
] as const;

const defectOptions = [
  { value: '' as const, label: 'All defect types' },
  ...defectEntries.map(([value, defect]) => ({ value, label: defect.label })),
];

interface DashboardProps {
  inspections: Inspection[]; models: Model[]; history: Operation; retry: () => void;
  renderTable: (rows: Inspection[]) => ReactNode;
}

export function DashboardScreen({ inspections, ...props }: DashboardProps) {
  const { params, update } = useFilterParams();
  const filters = useMemo<AnalyticsFilters>(() => ({
    period: periodOptions.find(({ value }) => value === params.get('period'))?.value ?? defaultFilters.period,
    model: params.get('model') ?? defaultFilters.model,
    defect: defectOptions.find(({ value }) => value === params.get('defect'))?.value ?? defaultFilters.defect,
  }), [params]);
  const setFilters = ({ period, model, defect }: AnalyticsFilters) =>
    update({ period: period === defaultFilters.period ? '' : period, model, defect });
  const [now] = useState(() => new Date());
  const stats = selectAnalytics(inspections, filters, now);
  return <DashboardView {...props} stats={stats} filters={filters} setFilters={setFilters} />;
}

function DashboardView({ models, history, retry, renderTable, stats, filters, setFilters }: Omit<DashboardProps, 'inspections'> & {
  stats: Stats; filters: AnalyticsFilters; setFilters: (filters: AnalyticsFilters) => void;
}) {
  const metrics = [
    { label: 'Total inspections', value: String(stats.total), detail: 'Completed analyses', icon: ListChecks },
    { label: 'Detected defects', value: String(stats.defectCount), detail: 'Across filtered inspections', icon: TriangleAlert },
    { label: 'Average confidence', value: stats.confidence === null ? 'N/A' : (stats.confidence * 100).toFixed(1), unit: stats.confidence === null ? '' : '%', detail: 'Across detected objects', icon: Crosshair },
    { label: 'Avg. inference time', value: stats.inference === null ? 'N/A' : stats.inference.toFixed(1), unit: stats.inference === null ? '' : 'ms', detail: 'Per completed inspection', icon: Timer },
  ];
  const filtering = filters.period !== defaultFilters.period || !!filters.model || !!filters.defect;
  return <div className="dashboard">
    <PageHeading title="Dashboard" description="Review inspection activity, detected defects and model performance."
      action={<Link to="/detection/new" className="button primary"><Plus size={17} /> New detection</Link>} />
    <div className="analytics-toolbar">
      <h2>Inspection overview</h2>
      <div className="filter-controls dashboard-filters">
        <Select label="Period" value={filters.period} options={periodOptions} onChange={(period) => setFilters({ ...filters, period })} />
        <Select label="Model" value={filters.model}
          options={[{ value: '', label: 'All models' }, ...models.map((model) => ({ value: model.id, label: model.name }))]}
          onChange={(model) => setFilters({ ...filters, model })} />
        <Select label="Defect type" value={filters.defect} options={defectOptions} onChange={(defect) => setFilters({ ...filters, defect })} />
        <button type="button" className="button secondary small reset-filter" disabled={!filtering} onClick={() => setFilters(defaultFilters)}>
          <RotateCcw size={14} aria-hidden="true" /> Reset
        </button>
      </div>
    </div>
    {history.status !== 'ready' ? <StatusCard operation={history} onRetry={retry} pending="Loading inspection analytics…" /> : <>
      <div className="card metric-grid overview-metrics">{metrics.map(({ label, value, detail, icon: Icon, unit }) => <section className="metric-card" key={label}>
        <div className="metric-label">{label}<Icon size={16} aria-hidden="true" /></div>
        <strong className="metric-value">{value}{unit && <small>{unit}</small>}</strong><p>{detail}</p>
      </section>)}</div>
      {stats.total === 0 ? <EmptyCard title="No inspections in this view">Run a detection or change the filters to see results.</EmptyCard> : <>
        <div className="chart-grid"><ActivityChart trend={stats.trend} /><DistributionChart stats={stats} /></div>
        <section className="card recent-card">
          <div className="card-heading"><h2>Recent inspections</h2><Link className="button secondary small" to="/inspections">View history <ArrowRight size={15} /></Link></div>
          {renderTable(stats.rows.slice(0, 5))}
        </section>
      </>}
    </>}
  </div>;
}

function formatDay(value: string) {
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(value));
}
function ActivityChart({ trend }: { trend: Stats['trend'] }) {
  const axis = { fontSize: 11, fill: 'var(--muted)', fontFamily: 'var(--mono)' };
  return <section className="card chart-card" aria-label="Inspection activity chart">
    <div className="card-heading"><div><h2>Inspection activity</h2><p>Completed analyses over time</p></div></div>
    <div className="activity-chart">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 450, height: 200 }}>
        <BarChart data={trend} margin={{ left: -18, right: 4, bottom: 0, top: 8 }} accessibilityLayer>
          <CartesianGrid stroke="var(--border)" vertical={false} strokeDasharray="2 3" />
          <XAxis dataKey="date" tickFormatter={formatDay} tick={axis} axisLine={false} tickLine={false} minTickGap={24} tickMargin={10} />
          <YAxis allowDecimals={false} tick={axis} axisLine={false} tickLine={false} tickMargin={8} />
          <Tooltip labelFormatter={(label) => {
            const point = trend.find((entry) => entry.date === label);
            return point && point.from !== point.date ? `${formatDay(point.from)} – ${formatDay(point.date)}` : formatDay(String(label));
          }} cursor={{ fill: 'var(--surface-muted)' }} contentStyle={{ borderRadius: 6, borderColor: 'var(--border)' }} />
          <Bar dataKey="count" name="Inspections" fill="var(--accent)" maxBarSize={34} radius={[2, 2, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  </section>;
}

function DistributionChart({ stats }: { stats: Stats }) {
  return <section className="card chart-card" aria-label="Defect distribution chart">
    <div className="card-heading"><div><h2>Defect distribution</h2><p>Share of detected objects by category</p></div></div>
    <ul className="distribution-list">{stats.distribution.map((entry) => {
      const share = stats.defectCount ? entry.value / stats.defectCount * 100 : 0;
      return <li key={entry.id}>
        <div className="distribution-label">
          <span>{entry.label}</span>
          <strong>{entry.value} <small>· {share.toFixed(0)}%</small></strong>
        </div>
        <div className="distribution-track" aria-hidden="true"><span style={{ backgroundColor: entry.color, width: `${share}%` }} /></div>
      </li>;
    })}</ul>
  </section>;
}
