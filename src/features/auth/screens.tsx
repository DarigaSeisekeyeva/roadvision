import { useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowRight, Eye, EyeOff, FlaskConical, LoaderCircle, ScanLine, UserRound } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../shared/hooks';
import { demoCredentials } from '../../shared/domain';
import type { User } from '../../shared/domain';
import type { Operation } from '../../shared/async';
import { Brand, InlineFeedback, PageHeading } from '../../shared/ui';
import { renameProfile, signIn } from './state';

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
        <div className="login-tag"><ScanLine size={16} /> ROAD SURFACE INTELLIGENCE</div>
        <h1>See the road<br />in <em>greater detail.</em></h1>
        <p>Inspect road imagery and compare model performance from one research workspace.</p>
      </div>
      <div className="login-visual-end"><FlaskConical size={15} /> RoadVision research demo</div>
    </div>
    <section className="login-panel">
      <div className="login-inner">
        <div className="login-mobile-brand"><Brand /></div>
        <div className="login-eyebrow">RESEARCHER ACCESS</div>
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
  return <ProfileForm key={user.id} user={user} operation={operation} save={(name) => dispatch(renameProfile(name))} />;
}

function ProfileForm({ user, operation, save }: { user: User; operation: Operation; save: (value: string) => void }) {
  const [name, setName] = useState(user.name);
  const saving = operation.status === 'loading';
  return <>
    <PageHeading title="Profile" description="Manage how you appear in the RoadVision workspace." />
    <section className="card form-card">
      <div className="form-card-heading"><span className="soft-icon"><UserRound size={22} /></span><div><h2>Account information</h2><p>Demo researcher account</p></div></div>
      <form className="form-stack" onSubmit={(event) => { event.preventDefault(); if (!saving && name.trim() !== user.name) save(name.trim()); }}>
        <label className="text-field">Display name<input value={name} onChange={(event) => setName(event.target.value)} required minLength={2} maxLength={60} /></label>
        <label className="text-field">Email<input value={user.email} readOnly /></label>
        <label className="text-field">Role<input value={user.role} readOnly /></label>
        <InlineFeedback operation={operation} success={name.trim() === user.name ? 'Profile saved.' : undefined} />
        <div><button className="button primary" disabled={saving || name.trim().length < 2 || name.trim() === user.name}>{saving ? 'Saving…' : 'Save profile'}</button></div>
      </form>
    </section>
  </>;
}
