import { useMemo, useState } from 'react';
import { FilterX, Plus, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { defectEntries } from '../../shared/domain';
import type { DefectType, Model } from '../../shared/domain';
import { useAppDispatch, useAppSelector } from '../../shared/hooks';
import { Select } from '../../shared/select';
import { EmptyCard, PageHeading, StatusCard } from '../../shared/ui';
import { inspectionSelectors, loadInspections } from './state';
import { InspectionTable } from './table';

export function HistoryScreen({ models }: { models: Model[] }) {
  const dispatch = useAppDispatch();
  const inspections = useAppSelector(inspectionSelectors.selectAll);
  const history = useAppSelector((state) => state.detection.history);
  const [search, setSearch] = useState('');
  const [model, setModel] = useState('');
  const [defect, setDefect] = useState<DefectType | ''>('');
  const [order, setOrder] = useState('new');
  const rows = useMemo(() => {
    const items = inspections.filter((inspection) => inspection.filename.toLowerCase().includes(search.trim().toLowerCase())
      && (!model || inspection.model.id === model) && (!defect || inspection.defects.some((item) => item.type === defect)));
    return order === 'old' ? items.reverse() : items;
  }, [inspections, search, model, defect, order]);

  return <>
    <PageHeading title="Detection history" description="Find and review completed road surface inspections."
      action={<Link className="button primary" to="/detection/new"><Plus size={18} /> New detection</Link>} />
    <section className="card history-card">
      <div className="history-filters">
        <label className="search-field"><span className="sr-only">Search by image name</span><Search size={17} /><input placeholder="Search by image name" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <Select label="Model" value={model} onChange={setModel}
          options={[{ value: '', label: 'All models' }, ...models.map((item) => ({ value: item.id, label: item.name }))]} />
        <Select label="Defect type" value={defect} onChange={setDefect}
          options={[{ value: '' as const, label: 'All defect types' }, ...defectEntries.map(([value, entry]) => ({ value, label: entry.label }))]} />
        <Select label="Sort by date" value={order} onChange={setOrder}
          options={[{ value: 'new', label: 'Newest first' }, { value: 'old', label: 'Oldest first' }]} />
        <button type="button" className="button secondary small reset-filter" disabled={!search && !model && !defect && order === 'new'}
          onClick={() => { setSearch(''); setModel(''); setDefect(''); setOrder('new'); }}><FilterX size={15} aria-hidden="true" /> Clear</button>
      </div>
      {history.status !== 'ready' ? <StatusCard operation={history} onRetry={() => void dispatch(loadInspections())} pending="Loading inspection history…" /> :
        rows.length ? <><InspectionTable rows={rows} /><p className="table-footer">{rows.length} {rows.length === 1 ? 'inspection' : 'inspections'}</p></> :
        <EmptyCard title="No inspections found">{inspections.length ? 'Try another filename or clear the filters.' : 'Completed detections will appear here.'}</EmptyCard>}
    </section>
  </>;
}
