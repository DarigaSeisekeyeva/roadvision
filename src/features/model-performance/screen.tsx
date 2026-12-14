import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Cpu, FlaskConical, Gauge, HardDrive, Laptop, Timer } from 'lucide-react';
import { idle } from '../../shared/async';
import type { Operation, Resource } from '../../shared/async';
import { metricSpecs } from '../../shared/domain';
import type { Benchmark, Device, Metric, Model, UserSettings } from '../../shared/domain';
import { useAppDispatch, useAppSelector } from '../../shared/hooks';
import { Select } from '../../shared/select';
import { EmptyCard, PageHeading, StatusCard } from '../../shared/ui';
import { compare, formatMetric } from './metrics';
import { loadBenchmark, loadDevices, loadModels } from './state';

export function PerformanceScreen({ preferences }: { preferences: Resource<UserSettings | null> }) {
  const dispatch = useAppDispatch();
  const { models, devices, benchmarks } = useAppSelector((state) => state.performance);
  const [selectedDevice, setSelectedDevice] = useState<string>();
  const [baselineId, setBaselineId] = useState<string>();
  const [optimizedId, setOptimizedId] = useState<string>();
  const waitingForPreferences = preferences.status === 'idle' || preferences.status === 'loading';
  const device = waitingForPreferences ? undefined :
    devices.data.find((item) => item.id === (selectedDevice ?? preferences.data?.defaultDeviceId)) ?? devices.data[0];
  const result = device ? benchmarks[device.id] : undefined;
  useEffect(() => {
    if (device && !result) void dispatch(loadBenchmark(device.id));
  }, [dispatch, device, result]);
  const baseline = models.data.find((model) => model.type === 'Baseline' && model.id === baselineId) ?? models.data.find((model) => model.type === 'Baseline');
  const optimized = models.data.find((model) => model.type === 'Optimized' && model.id === optimizedId) ?? models.data.find((model) => model.type === 'Optimized');

  return <>
    <PageHeading title="Model performance" description="Compare detection quality and resource usage across device profiles." />
    {models.status !== 'ready' ? <StatusCard operation={models} onRetry={() => void dispatch(loadModels())} pending="Loading model catalog…" /> :
      devices.status !== 'ready' ? <StatusCard operation={devices} onRetry={() => void dispatch(loadDevices())} pending="Loading device profiles…" /> :
      waitingForPreferences ? <StatusCard operation={preferences} pending="Loading workspace preferences…" /> :
      device && baseline && optimized ? <PerformanceView device={device} devices={devices.data} models={models.data} baseline={baseline} optimized={optimized}
        selectDevice={setSelectedDevice} selectBaseline={setBaselineId} selectOptimized={setOptimizedId} benchmark={result?.data}
        operation={result ?? idle()} retry={() => void dispatch(loadBenchmark(device.id))} /> :
      <EmptyCard title="No comparison available">A baseline model, an optimized model and a device profile are required.</EmptyCard>}
  </>;
}

function PerformanceView({ device, devices, models, baseline, optimized, selectDevice, selectBaseline, selectOptimized, benchmark, operation, retry }: {
  device: Device; devices: Device[]; models: Model[]; baseline: Model; optimized: Model;
  selectDevice: (id: string) => void; selectBaseline: (id: string) => void; selectOptimized: (id: string) => void;
  benchmark?: Benchmark | null; operation: Operation; retry: () => void;
}) {
  const baseMetrics = benchmark?.results.find((result) => result.modelId === baseline.id)?.metrics;
  const optMetrics = benchmark?.results.find((result) => result.modelId === optimized.id)?.metrics;
  return <>
    <section className="card benchmark-controls"><div className="form-card-heading"><span className="soft-icon"><Laptop size={22} /></span><div><h2>Comparison setup</h2><p>{device.description}</p></div></div>
      <div className="filter-controls">
        <Select label="Device profile" value={device.id} onChange={selectDevice}
          options={devices.map((item) => ({ value: item.id, label: item.name }))} />
        <Select label="Baseline model" value={baseline.id} onChange={selectBaseline}
          options={models.filter((item) => item.type === 'Baseline').map((item) => ({ value: item.id, label: `${item.name} v${item.version}` }))} />
        <Select label="Optimized model" value={optimized.id} onChange={selectOptimized}
          options={models.filter((item) => item.type === 'Optimized').map((item) => ({ value: item.id, label: `${item.name} v${item.version}` }))} />
      </div>
    </section>
    <div className="catalog-grid">{models.map((model) => <section className="card catalog-card" key={model.id}>
      <span className={`soft-icon ${model.type === 'Baseline' ? 'soft-blue' : ''}`}><Cpu size={20} /></span>
      <div><span className={`model-chip ${model.type === 'Optimized' ? 'optimized' : ''}`}>{model.type}</span><h3>{model.name} <small>v{model.version}</small></h3><p>{model.description}</p></div>
      <strong>{model.size} MB</strong>
    </section>)}</div>
    {operation.status !== 'ready' ? <StatusCard operation={operation} onRetry={retry} pending={`Loading ${device.name} benchmarks…`} /> :
      benchmark && baseMetrics && optMetrics ? <>
        <section className="card benchmark-context"><FlaskConical size={18} /><div><strong>Simulated benchmark conditions</strong><p>{device.name} · {benchmark.dataset} · {benchmark.inputSize} · {benchmark.evaluation}</p></div></section>
        <div className="metric-grid benchmark-charts">{[
          { id: 'inference', icon: Timer }, { id: 'size', icon: HardDrive }, { id: 'memory', icon: Cpu }, { id: 'map', icon: Gauge },
        ].map(({ id, icon: Icon }) => {
          const metric = metricSpecs.find((item) => item.id === id)!;
          return <section className="card mini-chart" key={id}><h3><Icon size={17} /> {metric.label}</h3>
            <PairBars metric={metric} baseline={baseMetrics[metric.id]} optimized={optMetrics[metric.id]} />
          </section>;
        })}</div>
        <section className="card recent-card"><div className="card-heading"><div><h2>Benchmark comparison</h2><p>Change from baseline. Quality differences use percentage points.</p></div></div>
          <div className="table-scroll"><table className="data-table benchmark-table"><thead><tr><th>Metric</th><th>{baseline.name}</th><th>{optimized.name}</th><th>Change</th></tr></thead>
            <tbody>{metricSpecs.map((metric) => {
              const difference = compare(metric, baseMetrics[metric.id], optMetrics[metric.id]);
              const DirectionIcon = difference.label.startsWith('+') ? ArrowUp : ArrowDown;
              return <tr key={metric.id}><td><strong>{metric.label}</strong></td><td>{formatMetric(baseMetrics[metric.id], metric)}</td><td>{formatMetric(optMetrics[metric.id], metric)}</td><td>
                <span className={`delta ${difference.direction}`}>{difference.direction !== 'neutral' && <DirectionIcon size={14} />}{difference.label}<span className="sr-only">{difference.direction === 'neutral' ? '' : ` (${difference.direction})`}</span></span>
              </td></tr>;
            })}</tbody>
          </table></div>
        </section>
      </> : <EmptyCard title="No benchmarks for this comparison">Select another device or model combination.</EmptyCard>}
  </>;
}

function PairBars({ metric, baseline, optimized }: { metric: Metric; baseline?: number; optimized?: number }) {
  const max = metric.unit === '%' ? 100 : Math.max(1, baseline ?? 0, optimized ?? 0) * 1.12;
  return <div className="pair-bars" aria-label={`${metric.label} comparison`}>
    {([{ label: 'Baseline', value: baseline }, { label: 'Optimized', value: optimized }]).map(({ label, value }) => <div key={label} className={label.toLowerCase()}>
      <div><span>{label}</span><strong>{formatMetric(value, metric)}</strong></div>
      <div className="bar-track"><i style={{ width: `${(value ?? 0) / max * 100}%` }} /></div>
    </div>)}
  </div>;
}
