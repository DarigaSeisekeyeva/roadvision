import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowRight, Eye, EyeOff, FlaskConical, LoaderCircle, Pencil, Upload } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../shared/hooks';
import { demoCredentials } from '../../shared/domain';
import type { ProfileUpdate, User } from '../../shared/domain';
import type { Operation } from '../../shared/async';
import { Brand, InlineFeedback, PageHeading, UserAvatar } from '../../shared/ui';
import { prepareProfilePhoto } from './avatar';
import { signIn, updateProfile } from './state';

export function SignInScreen() {
  const dispatch = useAppDispatch();
  const operation = useAppSelector((state) => state.auth.signIn);
  return <SignInForm operation={operation} authenticate={(email, password) => dispatch(signIn({ email, password }))} />;
}

function SignInForm({ operation, authenticate }: { operation: Operation; authenticate: (email: string, password: string) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const pending = operation.status === 'loading';
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pending) authenticate(email.trim(), password);
  }
  return <main className="login">
    <div className="login-visual">
      <Brand dark />
      <div className="login-story">
        <h1>Road surface<br />inspection</h1>
        <p>Inspect road imagery and compare model performance from one research workspace.</p>
      </div>
      <div className="login-visual-end"><FlaskConical size={15} /> RoadVision research demo</div>
    </div>
    <section className="login-panel">
      <div className="login-inner">
        <div className="login-mobile-brand"><Brand /></div>
        <h2>Sign in to RoadVision</h2>
        <p className="login-intro">Enter your credentials to open the workspace.</p>
        <form onSubmit={submit} className="form-stack">
          <label className="text-field">Email<input type="email" autoComplete="username" placeholder="you@example.com" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label className="text-field">Password<span className="password-wrap"><input type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Enter your password" required value={password} onChange={(event) => setPassword(event.target.value)} />
            <button type="button" className="icon-button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </span></label>
          <InlineFeedback operation={operation} />
          <button className="button primary login-submit" disabled={pending}>{pending ? <><LoaderCircle size={17} className="spin" /> Signing in…</> : <>Sign in <ArrowRight size={17} /></>}</button>
        </form>
        <div className="demo-login">
          <div className="demo-login-heading"><FlaskConical size={18} /><div><strong>Demo account</strong><p>Explore with simulated research data.</p></div></div>
          <dl><div><dt>Email</dt><dd>{demoCredentials.email}</dd></div><div><dt>Password</dt><dd>{demoCredentials.password}</dd></div></dl>
          <button className="button secondary demo-button" disabled={pending} onClick={() => { setEmail(demoCredentials.email); setPassword(demoCredentials.password); authenticate(demoCredentials.email, demoCredentials.password); }}>Continue with demo account <ArrowRight size={16} /></button>
        </div>
      </div>
    </section>
  </main>;
}

export function ProfileScreen({ user }: { user: User }) {
  const dispatch = useAppDispatch();
  const operation = useAppSelector((state) => state.auth.profile);
  return <ProfileCard key={user.id} user={user} operation={operation}
    save={(update) => dispatch(updateProfile(update)).unwrap()} />;
}

interface ProfileProps {
  user: User;
  operation: Operation;
  save: (update: ProfileUpdate) => Promise<User>;
}

function ProfileCard({ user, operation, save }: ProfileProps) {
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const editButton = useRef<HTMLButtonElement>(null);

  return <>
    <PageHeading title="Profile" description="Manage how you appear in the RoadVision workspace." />
    <section className="card form-card">
      <div className="form-card-heading profile-card-heading">
        <div>
          <h2>Account information</h2>
          {user.email === demoCredentials.email && <p>Demo researcher account</p>}
        </div>
        <button ref={editButton} type="button" className="button secondary small" hidden={editing}
          onClick={() => { setSaved(false); setEditing(true); }}><Pencil size={15} aria-hidden="true" /> Edit profile</button>
      </div>
      {editing ? <ProfileEditor user={user} operation={operation} save={save} close={(didSave) => {
        setSaved(didSave);
        setEditing(false);
        requestAnimationFrame(() => editButton.current?.focus());
      }} /> : <>
        <div className="profile-identity">
          <UserAvatar name={user.name} photo={user.avatarUrl} large />
          <strong>{user.name}</strong>
        </div>
        <AccountDetails user={user} />
        {saved && <p className="inline-feedback success profile-feedback" role="status">Profile saved.</p>}
      </>}
    </section>
  </>;
}

function AccountDetails({ user }: { user: User }) {
  return <dl className="profile-details">
    <div><dt>Email</dt><dd>{user.email}</dd></div>
    <div><dt>Role</dt><dd>{user.role}</dd></div>
  </dl>;
}

function ProfileEditor({ user, operation, save, close }: ProfileProps & { close: (saved: boolean) => void }) {
  const [name, setName] = useState(user.name);
  const [photo, setPhoto] = useState(user.avatarUrl ?? null);
  const [photoError, setPhotoError] = useState('');
  const [preparing, setPreparing] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const saving = operation.status === 'loading';
  const changed = name.trim() !== user.name || photo !== (user.avatarUrl ?? null);

  async function choosePhoto(file?: File) {
    if (!file) return;
    setPhotoError('');
    setPreparing(true);
    try {
      setPhoto(await prepareProfilePhoto(file));
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : 'The profile photo could not be prepared.');
    } finally {
      setPreparing(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!changed || saving || preparing || name.trim().length < 2) return;
    setSubmitted(true);
    try {
      await save({ name: name.trim(), avatarUrl: photo });
      close(true);
    } catch {
      // The operation state surfaces the save error and the draft stays open.
    }
  }

  return <form className="form-stack" onSubmit={(event) => void submit(event)}>
    <div className="profile-identity">
      <UserAvatar name={name.trim() || user.name} photo={photo} large />
      <div className="profile-photo-controls">
        <input ref={input} type="file" hidden aria-label="Profile photo file"
          accept="image/jpeg,image/png,image/webp" disabled={saving || preparing}
          onChange={(event) => { void choosePhoto(event.target.files?.[0]); event.target.value = ''; }} />
        <div className="profile-actions">
          <button type="button" className="button secondary small" disabled={saving || preparing} onClick={() => input.current?.click()}>
            <Upload size={15} aria-hidden="true" /> {photo ? 'Change photo' : 'Upload photo'}
          </button>
          {photo && <button type="button" className="button secondary small" disabled={saving || preparing}
            onClick={() => { setPhoto(null); setPhotoError(''); }}>Remove photo</button>}
        </div>
        <p>JPG, PNG or WebP up to 5 MB.</p>
      </div>
    </div>
    {preparing && <p className="inline-feedback" role="status">Preparing profile photo…</p>}
    {photoError && <p className="inline-feedback error" role="alert">{photoError} Your selected photo is unchanged.</p>}
    <label className="text-field">Display name
      <input value={name} onChange={(event) => setName(event.target.value)} required minLength={2} maxLength={60} disabled={saving} autoFocus />
    </label>
    <AccountDetails user={user} />
    {submitted && <InlineFeedback operation={operation} />}
    <div className="profile-actions">
      <button className="button primary" disabled={saving || preparing || !changed || name.trim().length < 2}>{saving ? 'Saving…' : 'Save profile'}</button>
      <button type="button" className="button secondary" disabled={saving} onClick={() => close(false)}>Cancel</button>
    </div>
  </form>;
}
