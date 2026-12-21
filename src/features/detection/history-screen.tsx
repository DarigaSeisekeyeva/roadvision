import { useMemo } from 'react';
import { FilterX, Plus, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { defectEntries } from '../../shared/domain';
import type { Model } from '../../shared/domain';
import { useFilterParams } from '../../shared/filter-params';
import { useAppDispatch, useAppSelector } from '../../shared/hooks';
import { Select } from '../../shared/select';
import { EmptyCard, PageHeading, StatusCard } from '../../shared/ui';
import { inspectionSelectors, loadInspections } from './state';
import { InspectionTable } from './table';
import { VirtualInspectionTable } from './virtual-table';

export function HistoryScreen({ models }: { models: Model[] }) {
  const dispatch = useAppDispatch();
  const inspections = useAppSelector(inspectionSelectors.selectAll);
  const history = useAppSelector((state) => state.detection.history);
  const { params, update } = useFilterParams();
  const search = params.get('q') ?? '';
  const model = params.get('model') ?? '';
  const defect = defectEntries.find(([value]) => value === params.get('defect'))?.[0] ?? '';
  const order = params.get('order') === 'old' ? 'old' : 'new';
  const searchableInspections = useMemo(() => inspections.map((inspection) => ({
    inspection,
    filename: inspection.filename.toLowerCase(),
  })), [inspections]);
  const rows = useMemo(() => {
    const query = search.trim().toLowerCase();
    const matches = searchableInspections.filter(({ inspection, filename }) => filename.includes(query)
      && (!model || inspection.model.id === model) && (!defect || inspection.defects.some((item) => item.type === defect)));
    if (order === 'old') matches.reverse();
    return matches.map(({ inspection }) => inspection);
  }, [searchableInspections, search, model, defect, order]);

  const ResultTable = rows.length > 100 ? VirtualInspectionTable : InspectionTable;
  return <>
    <PageHeading title="Detection history" description="Find and review completed road surface inspections."
      action={<Link className="button primary" to="/detection/new"><Plus size={18} /> New detection</Link>} />
    <section className="card history-card">
      <div className="history-filters">
        <label className="search-field"><span className="sr-only">Search by image name</span><Search size={17} /><input placeholder="Search by image name" value={search} onChange={(event) => update({ q: event.target.value })} /></label>
        <Select label="Model" value={model} onChange={(model) => update({ model })}
          options={[{ value: '', label: 'All models' }, ...models.map((item) => ({ value: item.id, label: item.name }))]} />
        <Select label="Defect type" value={defect} onChange={(defect) => update({ defect })}
          options={[{ value: '' as const, label: 'All defect types' }, ...defectEntries.map(([value, entry]) => ({ value, label: entry.label }))]} />
        <Select label="Sort by date" value={order} onChange={(order) => update({ order: order === 'new' ? '' : order })}
          options={[{ value: 'new', label: 'Newest first' }, { value: 'old', label: 'Oldest first' }]} />
        <button type="button" className="button secondary small reset-filter" disabled={!search && !model && !defect && order === 'new'}
          onClick={() => update({ q: '', model: '', defect: '', order: '' })}><FilterX size={15} aria-hidden="true" /> Clear</button>
      </div>
      {history.status !== 'ready' ? <StatusCard operation={history} onRetry={() => void dispatch(loadInspections())} pending="Loading inspection history…" /> :
        rows.length ? <><ResultTable rows={rows} historySearch={params.toString()} /><p className="table-footer">{rows.length} {rows.length === 1 ? 'inspection' : 'inspections'}</p></> :
        <EmptyCard title="No inspections found">{inspections.length ? 'Try another filename or clear the filters.' : 'Completed detections will appear here.'}</EmptyCard>}
    </section>
  </>;
}
