import { useEffect, useRef, useState } from 'react';
import type { DragEvent, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, CircleHelp, Cpu, ImagePlus, LoaderCircle, ScanLine, UploadCloud, X } from 'lucide-react';
import { useAppDispatch, useAppSelector, useObjectUrl } from '../../shared/hooks';
import { Select } from '../../shared/select';
import { EmptyCard, InlineFeedback, PageHeading, StatusCard } from '../../shared/ui';
import type { Operation, Resource } from '../../shared/async';
import type { Model, Sample } from '../../shared/domain';
import { clearRunFeedback, loadSamples, runInspection } from './state';
import { rememberImage, validateImage } from './image';

type Selection = { sample: Sample } | { file: File };
interface DetectionFormProps {
  selection?: Selection; preview?: string; models: Model[]; modelId: string; setModel: (id: string) => void;
  samples: Resource<Sample[]>; chooseSample: (sample: Sample) => void; chooseFile: (file?: File) => void; clear: () => void;
  retrySamples: () => void; validating: boolean; error?: string; retainImage?: () => void; operation: Operation; run: () => void;
}

export function NewDetectionScreen({ modelCatalog, defaultModelId, retryModels }: {
  modelCatalog: Resource<Model[]>; defaultModelId?: string; retryModels: () => void;
}) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { samples, run: operation } = useAppSelector((state) => state.detection);
  const [selection, setSelection] = useState<Selection>();
  const [chosenModel, setChosenModel] = useState<string>();
  const [error, setError] = useState<string>();
  const [validating, setValidating] = useState(false);
  const validationId = useRef(0);
  const operationId = useRef<string | undefined>(undefined);
  const active = useRef(true);
  const submitting = useRef(false);
  const file = selection && 'file' in selection ? selection.file : undefined;
  const sample = selection && 'sample' in selection ? selection.sample : undefined;
  const objectUrl = useObjectUrl(file);
  const modelId = chosenModel ?? modelCatalog.data.find((model) => model.id === defaultModelId)?.id ?? modelCatalog.data[0]?.id ?? '';

  useEffect(() => {
    if (samples.status === 'idle') void dispatch(loadSamples());
  }, [dispatch, samples.status]);
  useEffect(() => {
    active.current = true;
    void dispatch(clearRunFeedback());
    return () => { active.current = false; };
  }, [dispatch]);

  function resetAttempt() {
    operationId.current = undefined;
    void dispatch(clearRunFeedback());
  }
  function choose(next?: Selection) {
    validationId.current++;
    setValidating(false);
    setError(undefined);
    resetAttempt();
    setSelection(next);
  }
  async function chooseFile(next?: File) {
    if (!next) return;
    const id = ++validationId.current;
    resetAttempt();
    setError(undefined);
    setValidating(true);
    const message = await validateImage(next);
    if (id !== validationId.current || !active.current) return;
    setValidating(false);
    if (message) { setError(message); return; }
    choose({ file: next });
  }
  async function run() {
    if (!selection || !modelId || submitting.current || validating || error || operation.status === 'loading') return;
    submitting.current = true;
    const id = operationId.current ??= crypto.randomUUID();
    try {
      const result = await dispatch(runInspection({ operationId: id, modelId, sampleId: sample?.id, filename: sample?.filename ?? file!.name })).unwrap();
      if (file && active.current) rememberImage(result.inspection.id, file);
      if (active.current) await navigate(`/inspections/${result.inspection.id}`);
    } catch {
      // The operation state renders the API error and preserves the selected inputs for retry.
    } finally {
      submitting.current = false;
    }
  }

  return <>
    <PageHeading title="New detection" description="Select a road surface image and a model to run a simulated inspection." />
    {modelCatalog.status !== 'ready' ? <StatusCard operation={modelCatalog} onRetry={retryModels} pending="Loading detection models…" /> :
      modelCatalog.data.length === 0 ? <EmptyCard title="No detection models available" /> :
      <DetectionForm selection={selection} preview={sample?.imageUrl ?? objectUrl} models={modelCatalog.data} modelId={modelId}
        setModel={(id) => { resetAttempt(); setChosenModel(id); }} samples={samples} chooseSample={(next) => choose({ sample: next })}
        chooseFile={(next) => void chooseFile(next)} clear={() => choose()} retrySamples={() => void dispatch(loadSamples())}
        validating={validating} error={error} retainImage={selection ? () => choose(selection) : undefined} operation={operation} run={() => void run()} />}
  </>;
}

function DetectionForm(props: DetectionFormProps) {
  const { selection, preview, models, modelId, setModel, samples, chooseSample, chooseFile, clear, retrySamples, validating, error, retainImage, operation, run } = props;
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const pending = operation.status === 'loading';
  const filename = selection ? ('file' in selection ? selection.file.name : selection.sample.filename) : undefined;
  function drop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    setDragging(false);
    if (!pending) chooseFile(event.dataTransfer.files[0]);
  }
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); run(); }
  return <form className="detection-layout" onSubmit={submit}>
    <section className="card source-card">
      <div className="card-heading"><div><h2>Road surface image</h2><p>Upload a file or start with a demo image.</p></div><span className="small-icon"><ImagePlus size={18} /></span></div>
      <input ref={input} type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" aria-label="Upload road image" className="sr-only" tabIndex={-1} disabled={pending}
        onChange={(event) => { chooseFile(event.target.files?.[0]); event.currentTarget.value = ''; }} />
      {preview ? <div className="source-preview"><img src={preview} alt="Selected road surface" /><div className="source-preview-footer"><strong>{filename}</strong>
        <button type="button" className="button secondary small" onClick={() => input.current?.click()} disabled={pending}>Replace</button>
        <button type="button" className="icon-button" aria-label="Remove image" onClick={clear} disabled={pending}><X size={17} /></button>
      </div></div> : <div className={`dropzone ${dragging ? 'dragging' : ''}`} onDragOver={(event) => { event.preventDefault(); if (!pending) setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={drop}>
        <span className="soft-icon"><UploadCloud size={26} /></span><strong>Drag and drop a road image here</strong><p>JPG, JPEG or PNG up to 10 MB</p>
        <button type="button" className="button secondary small" onClick={() => input.current?.click()} disabled={pending}>Browse files</button>
      </div>}
      {validating && <p className="inline-feedback" role="status">Checking image…</p>}
      {error && <div className="inline-feedback error image-error">
        <p role="alert">{error}{retainImage && ' The previous image is still selected. Choose a new file or confirm the previous image.'}</p>
        {retainImage && <button type="button" className="button secondary small" onClick={retainImage}>Use previous image</button>}
      </div>}
      <h3 className="source-label">Demo images</h3>
      {samples.status !== 'ready' ? <StatusCard operation={samples} onRetry={retrySamples} pending="Loading demo images…" /> :
        samples.data.length === 0 ? <EmptyCard title="No demo images available">You can still upload a file.</EmptyCard> :
        <div className="sample-grid">{samples.data.map((sample) => {
          const selected = !!selection && 'sample' in selection && selection.sample.id === sample.id;
          return <button type="button" key={sample.id} className={`sample ${selected ? 'selected' : ''}`} aria-pressed={selected} disabled={pending} onClick={() => chooseSample(sample)}>
            <img src={sample.imageUrl} alt="" /><span>{sample.name}</span>{selected && <i><Check size={13} /></i>}
          </button>;
        })}</div>}
    </section>
    <section className="card config-card"><div className="form-card-heading"><span className="soft-icon"><Cpu size={21} /></span><div><h2>Detection setup</h2><p>Choose the model for this inspection.</p></div></div>
      <Select label="Detection model" value={modelId} onChange={setModel} disabled={pending}
        options={models.map((model) => ({ value: model.id, label: `${model.name} v${model.version}` }))} />
      <div className="inline-note"><CircleHelp size={18} /><span>Results are simulated. Demo images include example annotations. Uploaded images receive synthetic results without bounding boxes.</span></div>
      <InlineFeedback operation={operation} />
      <button className="button primary wide" disabled={!selection || !modelId || pending || validating || Boolean(error)}>{pending ? <><LoaderCircle size={17} className="spin" /> Processing image…</> : <><ScanLine size={18} /> {operation.status === 'error' ? 'Retry detection' : 'Run detection'}</>}</button>
      {pending && <p className="operation-text" role="status">Running simulated detection…</p>}
    </section>
  </form>;
}
