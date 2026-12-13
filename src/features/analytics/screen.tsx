import { useState } from 'react';
import type { ReactNode } from 'react';
import { ArrowRight, CalendarDays, ChartNoAxesCombined, CircleGauge, Crosshair, Funnel, Plus, ScanLine, Timer, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { defectEntries } from '../../shared/domain';
import type { Inspection, Model, User } from '../../shared/domain';
import type { Operation } from '../../shared/async';
import { EmptyCard, Select, StatusCard } from '../../shared/ui';
import { defaultFilters, selectAnalytics } from './selectors';
import type { AnalyticsFilters } from './selectors';
type Stats = ReturnType<typeof selectAnalytics>;

interface DashboardProps {
  user: User; inspections: Inspection[]; models: Model[]; history: Operation; retry: () => void;
  renderTable: (rows: Inspection[]) => ReactNode;
}

export function DashboardScreen({ inspections, ...props }: DashboardProps) {
  const [filters, setFilters] = useState(defaultFilters);
  const [now] = useState(() => new Date());
  const stats = selectAnalytics(inspections, filters, now);
  return <DashboardView {...props} stats={stats} filters={filters} setFilters={setFilters} />;
}

function DashboardView({ user, models, history, retry, renderTable, stats, filters, setFilters }: Omit<DashboardProps, 'inspections'> & {
  stats: Stats; filters: AnalyticsFilters; setFilters: (filters: AnalyticsFilters) => void;
}) {
  const metrics = [
    { label: 'Total inspections', value: String(stats.total), detail: 'Completed analyses', icon: ScanLine, tone: 'teal' },
    { label: 'Detected defects', value: String(stats.defectCount), detail: 'Across filtered inspections', icon: TriangleAlert, tone: 'amber' },
    { label: 'Average confidence', value: stats.confidence === null ? 'N/A' : `${(stats.confidence * 100).toFixed(1)}%`, detail: 'Across detected objects', icon: Crosshair, tone: 'blue' },
    { label: 'Avg. inference time', value: stats.inference === null ? 'N/A' : `${stats.inference.toFixed(1)}`, unit: stats.inference === null ? '' : 'ms', detail: 'Simulated model latency', icon: Timer, tone: 'purple' },
  ];
  const filtering = filters.period !== defaultFilters.period || !!filters.model || !!filters.defect;
  return <div className="dashboard">
    <section className="dashboard-hero">
      <div className="hero-copy">
        <div className="hero-eyebrow"><ChartNoAxesCombined size={15} /> INSPECTION OVERVIEW</div>
        <h1>Dashboard</h1>
        <p>Welcome back, {user.name.split(' ')[0]}. Here’s how your road inspections are tracking.</p>
        <Link to="/detection/new" className="button hero-button"><Plus size={18} /> New detection <ArrowRight size={17} /></Link>
      </div>
    </section>
    <div className="analytics-toolbar">
      <div><h2>Inspection analytics</h2><p>Performance and defect trends across your inspections.</p></div>
      <div className="filter-controls">
        <Select label="Period" value={filters.period} onChange={(period) => setFilters({ ...filters, period: period as AnalyticsFilters['period'] })}>
          <option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="all">All time</option>
        </Select>
        <Select label="Model" value={filters.model} onChange={(model) => setFilters({ ...filters, model })}><option value="">All models</option>{models.map((model) => <option key={model.id} value={model.id}>{model.name}</option>)}</Select>
        <Select label="Defect type" value={filters.defect} onChange={(defect) => setFilters({ ...filters, defect: defect as AnalyticsFilters['defect'] })}><option value="">All defect types</option>{defectEntries.map(([id, info]) => <option key={id} value={id}>{info.label}</option>)}</Select>
        {filtering && <button className="button secondary small reset-filter" onClick={() => setFilters(defaultFilters)}><Funnel size={14} /> Reset</button>}
      </div>
    </div>
    {history.status !== 'ready' ? <StatusCard operation={history} onRetry={retry} pending="Loading inspection analytics…" /> : <>
      <div className="metric-grid">{metrics.map(({ label, value, detail, icon: Icon, tone, unit }) => <section className="card metric-card" key={label}>
        <div className="metric-label"><span className={`metric-icon ${tone}`}><Icon size={19} /></span>{label}</div>
        <strong className="metric-value">{value}{unit && <small>{unit}</small>}</strong><p>{detail}</p>
      </section>)}</div>
      {stats.total === 0 ? <EmptyCard title="No inspections in this view">Run a detection or change the filters to see results.</EmptyCard> : <>
        <div className="chart-grid"><ActivityChart trend={stats.trend} /><DistributionChart stats={stats} /></div>
        <section className="card recent-card">
          <div className="card-heading"><div><h2>Recent inspections</h2><p>Latest completed road surface analyses</p></div><Link className="button secondary small" to="/inspections">View history <ArrowRight size={15} /></Link></div>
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
  return <section className="card chart-card" aria-label="Inspection activity chart">
    <div className="card-heading"><div><h2>Inspection activity</h2><p>Completed analyses over time</p></div><span className="small-icon" aria-hidden="true"><CalendarDays size={17} /></span></div>
    <div className="activity-chart">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 450, height: 195 }}>
        <AreaChart data={trend} margin={{ left: -12, right: 10, bottom: 0, top: 8 }} accessibilityLayer>
          <defs><linearGradient id="activity-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#24b9a4" stopOpacity={0.25} /><stop offset="100%" stopColor="#24b9a4" stopOpacity={0.015} /></linearGradient></defs>
          <CartesianGrid stroke="#e9eef3" vertical={false} strokeDasharray="4 4" />
          <XAxis dataKey="date" tickFormatter={formatDay} tick={{ fontSize: 11, fill: '#677588' }} axisLine={false} tickLine={false} minTickGap={36} tickMargin={10} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#677588' }} axisLine={false} tickLine={false} tickMargin={8} />
          <Tooltip labelFormatter={(label) => {
            const point = trend.find((entry) => entry.date === label);
            return point && point.from !== point.date ? `${formatDay(point.from)} – ${formatDay(point.date)}` : formatDay(String(label));
          }} contentStyle={{ borderRadius: 10, borderColor: '#e1e9ef' }} />
          <Area type="monotone" dataKey="count" name="Inspections" stroke="#0e9487" strokeWidth={2.5} fill="url(#activity-fill)" isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  </section>;
}

function DistributionChart({ stats }: { stats: Stats }) {
  return <section className="card chart-card distribution-card" aria-label="Defect distribution chart">
    <div className="card-heading"><div><h2>Defect distribution</h2><p>Detected objects by category</p></div><span className="small-icon" aria-hidden="true"><CircleGauge size={17} /></span></div>
    <div className="distribution-body">
      <div className="donut">
        {stats.defectCount > 0 && <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 150, height: 150 }}>
          <PieChart><Pie data={stats.distribution.filter((entry) => entry.value)} dataKey="value" nameKey="label" cx="50%" cy="50%" outerRadius="90%" innerRadius="69%" paddingAngle={3} stroke="none" isAnimationActive={false}>
            {stats.distribution.filter((entry) => entry.value).map((entry) => <Cell key={entry.id} fill={entry.color} />)}
          </Pie></PieChart>
        </ResponsiveContainer>}
        <div className="donut-center"><strong>{stats.defectCount}</strong><span>Total defects</span></div>
      </div>
      <ul className="chart-legend">{stats.distribution.map((entry) => <li key={entry.id}><i style={{ background: entry.color }} /><span>{entry.label}</span><strong>{entry.value}</strong></li>)}</ul>
    </div>
  </section>;
}
