import { useId } from 'react';
import type { ReactNode } from 'react';
import { AlertCircle, ChevronDown, FlaskConical, Inbox, LoaderCircle } from 'lucide-react';
import type { Operation } from './async';

export function Brand({ dark = false }: { dark?: boolean }) {
  return <div className={`brand ${dark ? 'brand-dark' : ''}`}><img src="/favicon.svg" alt="" /><div><strong>RoadVision</strong><span>RESEARCH WORKSPACE</span></div></div>;
}

export function MockBadge() {
  return <span className="mock-badge"><FlaskConical size={13} aria-hidden="true" /> Mock data</span>;
}

export function PageHeading({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="page-heading"><div><h1>{title}</h1><p>{description}</p></div>{action}</div>;
}

export function Select({ label, value, onChange, children, disabled }: {
  label: string; value: string; onChange: (value: string) => void; children: ReactNode; disabled?: boolean;
}) {
  const labelId = useId();
  return <label className="select-field"><span id={labelId}>{label}</span><span className="select-wrap">
    <select aria-labelledby={labelId} value={value} onChange={(event) => onChange(event.target.value)} disabled={disabled}>{children}</select>
    <ChevronDown size={15} aria-hidden="true" />
  </span></label>;
}

export function StatusCard({ operation, onRetry, pending = 'Loading…' }: { operation: Operation; onRetry?: () => void; pending?: string }) {
  if (operation.status === 'ready') return null;
  if (operation.status === 'error') return <div className="state-card state-error" role="alert"><AlertCircle size={22} /><strong>{operation.error}</strong>
    {onRetry && <button type="button" className="button secondary small" onClick={onRetry}>Try again</button>}</div>;
  return <div className="state-card" role="status"><LoaderCircle className="spin" size={22} /> {pending}</div>;
}

export function EmptyCard({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="state-card empty-card"><Inbox size={24} /><strong>{title}</strong>{children && <p>{children}</p>}</div>;
}

export function InlineFeedback({ operation, success }: { operation: Operation; success?: string }) {
  if (operation.status === 'error') return <p className="inline-feedback error" role="alert">{operation.error}</p>;
  if (operation.status === 'ready' && success) return <p className="inline-feedback success" role="status">{success}</p>;
  return null;
}
