import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Bell, ChartNoAxesCombined, ChevronDown, ChevronRight, History, LayoutDashboard, LogOut, Menu, ScanLine, Settings as SettingsIcon, UserRound, X } from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import type { Operation } from '../shared/async';
import type { User } from '../shared/domain';
import { Brand, InlineFeedback, MockBadge } from '../shared/ui';

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, section: 'WORKSPACE' },
  { to: '/detection/new', label: 'New detection', icon: ScanLine },
  { to: '/inspections', label: 'Detection history', icon: History },
  { to: '/models', label: 'Model performance', icon: ChartNoAxesCombined },
  { to: '/notifications', label: 'Notifications', icon: Bell, section: 'PREFERENCES' },
  { to: '/settings', label: 'Settings', icon: SettingsIcon },
];
export function Layout({ user, unread, logout, onLogout, children }: {
  user: User; unread: number; logout: Operation; onLogout: () => void; children: ReactNode;
}) {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const navigation = useRef<HTMLDialogElement>(null);
  const closeNavigation = useRef<HTMLButtonElement>(null);
  const main = useRef<HTMLElement>(null);

  function openNavigation() {
    setMenu(false);
    navigation.current?.showModal();
    setOpen(true);
    closeNavigation.current?.focus();
  }

  function selectRoute() {
    setMenu(false);
    if (navigation.current?.open) {
      navigation.current.close();
      main.current?.focus({ preventScroll: true });
    }
  }
  const page = location.pathname === '/profile' ? 'Profile' : location.pathname.startsWith('/inspections/') ? 'Inspection details' :
    links.find((link) => link.to === location.pathname)?.label ?? 'Workspace';
  const initials = user.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  useEffect(() => {
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenu(false); };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, []);
  useEffect(() => {
    const mobile = window.matchMedia('(max-width: 900px)');
    function closeOnDesktop(event: MediaQueryListEvent) {
      if (!event.matches) navigation.current?.close();
    }
    mobile.addEventListener('change', closeOnDesktop);
    return () => mobile.removeEventListener('change', closeOnDesktop);
  }, []);
  useEffect(() => {
    document.title = `${page} | RoadVision`;
  }, [page]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return <div className="shell">
    <a href="#main" className="skip-link">Skip to content</a>
    <aside className="sidebar desktop-sidebar">
      <WorkspaceNavigation unread={unread} onNavigate={selectRoute} />
    </aside>
    <dialog ref={navigation} id="mobile-navigation" className="navigation-dialog" aria-label="Workspace navigation"
      onClose={() => setOpen(false)} onClick={(event) => {
        if (event.target === event.currentTarget) navigation.current?.close();
      }}>
      <div className="sidebar">
        <button ref={closeNavigation} className="sidebar-close icon-button" aria-label="Close navigation"
          onClick={() => navigation.current?.close()}><X size={22} /></button>
        <WorkspaceNavigation unread={unread} onNavigate={selectRoute} />
      </div>
    </dialog>
    <div className="workspace">
      <header className="topbar">
        <div className="top-left"><button className="icon-button nav-toggle" aria-label="Open navigation" aria-expanded={open} aria-controls="mobile-navigation" onClick={openNavigation}><Menu size={22} /></button>
          <div className="breadcrumbs"><span>Workspace</span><ChevronRight size={15} /><strong>{page}</strong></div>
        </div>
        <div className="top-actions">
          <MockBadge />
          <Link to="/notifications" className="icon-button top-bell" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} onClick={() => setMenu(false)}><Bell size={20} />{unread > 0 && <i />}</Link>
          <span className="top-divider" />
          <div className="account">
            <button className="account-button" aria-expanded={menu} aria-controls={menu ? 'account-menu' : undefined} aria-label="Account options" onClick={() => setMenu(!menu)}>
              <span className="avatar">{initials}</span><span className="account-copy"><strong>{user.name}</strong><span>{user.role}</span></span><ChevronDown size={15} className="account-chevron" />
            </button>
            {menu && <div className="account-menu" id="account-menu">
              <Link to="/profile" onClick={() => setMenu(false)}><UserRound size={16} /> Profile</Link>
              <button disabled={logout.status === 'loading'} onClick={onLogout}><LogOut size={16} /> {logout.status === 'loading' ? 'Signing out…' : 'Sign out'}</button>
              <InlineFeedback operation={logout} />
            </div>}
          </div>
        </div>
      </header>
      <main ref={main} id="main" className="content" tabIndex={-1}>{children}</main>
    </div>
  </div>;
}

function WorkspaceNavigation({ unread, onNavigate }: { unread: number; onNavigate: () => void }) {
  return <>
    <Link to="/" className="brand-link" aria-label="RoadVision dashboard" onClick={onNavigate}><Brand dark /></Link>
    <nav aria-label="Main navigation" className="side-nav">{links.map(({ to, label, icon: Icon, section }) => <div className="nav-group-item" key={to}>
      {section && <div className="nav-label">{section}</div>}
      <NavLink to={to} end={to === '/'} onClick={onNavigate} className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}><Icon size={19} strokeWidth={1.8} /><span>{label}</span>
        {to === '/notifications' && unread > 0 && <b className="nav-count">{unread}</b>}
      </NavLink>
    </div>)}</nav>
    <div className="sidebar-bottom"><span className="workspace-marker" aria-hidden="true" /> Research workspace</div>
  </>;
}
