import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { ArrowLeft, Check, ImageOff, Layers3, ScanLine } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { idle } from '../../shared/async';
import { dateTime, defectEntries, defectTypes } from '../../shared/domain';
import type { Inspection } from '../../shared/domain';
import { useAppDispatch, useAppSelector, useObjectUrl } from '../../shared/hooks';
import { PageHeading, StatusCard } from '../../shared/ui';
import { getImage } from './image';
import { inspectionSelectors, loadInspection } from './state';

export function DetailsScreen() {
  const { id = '' } = useParams();
  const { state } = useLocation();
  const historySearch = (state as { historySearch?: string } | null)?.historySearch;
  const dispatch = useAppDispatch();
  const inspection = useAppSelector((state) => inspectionSelectors.selectById(state, id));
  const operation = useAppSelector((state) => state.detection.details[id]);
  const image = useObjectUrl(getImage(id));
  useEffect(() => {
    if (!inspection && !operation) void dispatch(loadInspection(id));
  }, [dispatch, id, inspection, operation]);
  return <>
    <Link className="back-link" to={{ pathname: '/inspections', search: historySearch }}><ArrowLeft size={16} /> Detection history</Link>
    <PageHeading title="Inspection details" description={inspection?.filename ?? 'View the simulated inspection result.'} />
    {inspection ? <InspectionView key={inspection.id} inspection={inspection} image={inspection.imageUrl ?? image} /> :
      <StatusCard operation={operation ?? idle()} onRetry={() => void dispatch(loadInspection(id))} pending="Loading inspection…" />}
  </>;
}

function InspectionView({ inspection, image }: { inspection: Inspection; image?: string }) {
  const [showBoxes, setShowBoxes] = useState(true);
  const [selected, setSelected] = useState<string>();
  const [unavailable, setUnavailable] = useState(false);
  const hasBoxes = inspection.defects.some((defect) => defect.box);
  const counts = defectEntries.map(([id, info]) => ({ ...info, id, count: inspection.defects.filter((defect) => defect.type === id).length })).filter((item) => item.count);
  return <div className="details-layout">
    <section className="card annotation-card"><div className="card-heading"><div><h2>Road surface</h2><p>{inspection.sampleId ? 'Demo image with simulated annotations' : 'Original inspection image'}</p></div>
      {hasBoxes && <button className="button secondary small" aria-pressed={showBoxes} onClick={() => setShowBoxes(!showBoxes)}><Layers3 size={16} /> Bounding boxes</button>}</div>
      {image && !unavailable ? <div className="annotation"><img src={image} alt="Road surface for this inspection" onError={() => setUnavailable(true)} />
        {showBoxes && inspection.defects.map((defect) => defect.box && <button key={defect.id} className={`boundary-box ${selected === defect.id ? 'highlight' : ''}`}
          aria-label={`${defectTypes[defect.type].label}, ${Math.round(defect.confidence * 100)}% confidence`}
          onClick={() => setSelected(selected === defect.id ? undefined : defect.id)}
          style={{ '--box-color': defectTypes[defect.type].color, left: `${defect.box.x * 100}%`, top: `${defect.box.y * 100}%`, width: `${defect.box.width * 100}%`, height: `${defect.box.height * 100}%` } as CSSProperties}>
          <span>{defectTypes[defect.type].label} · {Math.round(defect.confidence * 100)}%</span>
        </button>)}
      </div> : <div className="unavailable"><ImageOff size={29} /><strong>Original image unavailable</strong><p>Saved inspection metadata and simulated results are available below.</p></div>}
      {!inspection.sampleId && <div className="inline-note"><ScanLine size={17} /> Synthetic results for illustration only. The uploaded image was not analyzed.</div>}
      <div className="defect-results"><h3>Detected objects <span>{inspection.defects.length}</span></h3>
        {inspection.defects.length ? <div className="defect-list">{inspection.defects.map((defect) => <button key={defect.id} className={selected === defect.id ? 'selected' : ''}
          aria-pressed={selected === defect.id} onClick={() => { setShowBoxes(true); setSelected(selected === defect.id ? undefined : defect.id); }}>
          <i style={{ background: defectTypes[defect.type].color }} /> {defectTypes[defect.type].label} <strong>{Math.round(defect.confidence * 100)}%</strong>
        </button>)}</div> : <p className="complete no-defects"><Check size={17} /> No defects in this simulated result.</p>}
      </div>
    </section>
    <section className="card summary-card"><div className="card-heading"><div><h2>Inspection summary</h2><p>Completed simulated analysis</p></div></div>
      <dl className="metadata">
        <dt>Inspection ID</dt><dd className="inspection-id">{inspection.id}</dd>
        <dt>Image</dt><dd>{inspection.filename}</dd>
        <dt>Model</dt><dd>{inspection.model.name} v{inspection.model.version}</dd>
        <dt>Analyzed at</dt><dd>{dateTime(inspection.createdAt)}</dd>
        <dt>Total defects</dt><dd>{inspection.defects.length}</dd>
        <dt>Simulated inference</dt><dd>{inspection.inferenceMs.toFixed(1)} ms</dd>
      </dl>
      {counts.length > 0 && <ul className="chart-legend summary-legend">{counts.map((item) => <li key={item.id}><i style={{ background: item.color }} /><span>{item.label}</span><strong>{item.count}</strong></li>)}</ul>}
    </section>
  </div>;
}
