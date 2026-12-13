import { useState } from 'react';
import { Bell, Cpu } from 'lucide-react';
import type { Operation, Resource } from '../../shared/async';
import type { Device, Model, UserSettings } from '../../shared/domain';
import { useAppDispatch, useAppSelector } from '../../shared/hooks';
import { EmptyCard, InlineFeedback, PageHeading, Select, StatusCard } from '../../shared/ui';
import { loadSettings, saveSettings } from './state';

export function SettingsScreen({ models, devices, retryModels, retryDevices }: {
  models: Resource<Model[]>; devices: Resource<Device[]>; retryModels: () => void; retryDevices: () => void;
}) {
  const dispatch = useAppDispatch();
  const { preferences, save } = useAppSelector((state) => state.settings);
  return <>
    <PageHeading title="Settings" description="Set the defaults for detections, model benchmarks and notifications." />
    {preferences.status !== 'ready' ? <StatusCard operation={preferences} onRetry={() => void dispatch(loadSettings())} pending="Loading settings…" /> :
      models.status !== 'ready' ? <StatusCard operation={models} onRetry={retryModels} pending="Loading available models…" /> :
      devices.status !== 'ready' ? <StatusCard operation={devices} onRetry={retryDevices} pending="Loading device profiles…" /> :
      preferences.data && models.data.length && devices.data.length ? <SettingsForm settings={preferences.data} models={models.data} devices={devices.data}
        operation={save} onSave={(settings) => void dispatch(saveSettings(settings))} /> :
      <EmptyCard title="Settings unavailable">The demo requires an available model and device profile.</EmptyCard>}
  </>;
}

function SettingsForm({ settings, models, devices, operation, onSave }: {
  settings: UserSettings; models: Model[]; devices: Device[]; operation: Operation; onSave: (settings: UserSettings) => void;
}) {
  const [draft, setDraft] = useState<Partial<UserSettings>>({});
  const values = { ...settings, ...draft };
  const saving = operation.status === 'loading';
  const changed = values.defaultModelId !== settings.defaultModelId || values.defaultDeviceId !== settings.defaultDeviceId ||
    values.detectionNotifications !== settings.detectionNotifications;
  return <form className="settings-form" onSubmit={(event) => { event.preventDefault(); if (changed && !saving) onSave(values); }}>
    <section className="card form-card"><div className="form-card-heading"><span className="soft-icon"><Cpu size={21} /></span><div><h2>Detection and benchmarks</h2><p>These selections apply when you open a new workflow.</p></div></div>
      <div className="form-stack">
        <Select label="Default detection model" value={values.defaultModelId} onChange={(id) => setDraft({ ...draft, defaultModelId: id })} disabled={saving}>
          {models.map((model) => <option value={model.id} key={model.id}>{model.name}</option>)}
        </Select>
        <Select label="Default device profile" value={values.defaultDeviceId} onChange={(id) => setDraft({ ...draft, defaultDeviceId: id })} disabled={saving}>
          {devices.map((device) => <option value={device.id} key={device.id}>{device.name}</option>)}
        </Select>
      </div>
    </section>
    <section className="card form-card"><div className="form-card-heading"><span className="soft-icon"><Bell size={21} /></span><div><h2>Notifications</h2><p>Control completion updates for new inspections.</p></div></div>
      <label className="toggle-row"><span><strong>Inspection completion</strong><small>Notify me when a detection finishes.</small></span>
        <input type="checkbox" role="switch" checked={values.detectionNotifications} disabled={saving}
          onChange={(event) => setDraft({ ...draft, detectionNotifications: event.target.checked })} />
      </label>
    </section>
    <InlineFeedback operation={operation} success={!changed ? 'Settings saved.' : undefined} />
    <button className="button primary" disabled={!changed || saving}>{saving ? 'Saving…' : 'Save settings'}</button>
  </form>;
}
