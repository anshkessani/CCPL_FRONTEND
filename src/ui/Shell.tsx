import { useEffect, useRef, useState, type ElementType, type ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Menu, X, LogOut, Bell, ChevronDown, LayoutGrid } from 'lucide-react'
import { Brand } from './Brand'
import ThemeToggle from './Theme'
import { greeting, initials, firstName } from '../lib/format'
import type { PortalKey } from '../lib/session'

export type NavItem = { to: string; label: string; icon: ElementType; end?: boolean; count?: number }
export type NavGroup = { title?: string; items: NavItem[] }
export type Notice = { kind: 'warn' | 'ok' | 'tip' | 'money'; title: string; body?: string; to?: string; action?: string }
export type MenuAction = { label: string; icon: ElementType; onClick: () => void }

type Props = {
  portal: PortalKey
  portalName: string
  nav: NavGroup[]
  user: { name: string; detail: string }
  /** Organisation card at the top of the side menu. */
  org?: { name: string; detail: string }
  notices?: Notice[]
  accountActions?: MenuAction[]
  onLogout: () => void
  children: ReactNode
}

/** Closes a popover on outside click or Escape. */
function usePopover() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const click = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', click)
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('mousedown', click); document.removeEventListener('keydown', key) }
  }, [open])
  return { open, setOpen, ref }
}

const DOT = { warn: 'var(--c2)', ok: 'var(--c1)', tip: 'var(--c3)', money: 'var(--c4)' }

function Notifications({ items }: { items: Notice[] }) {
  const { open, setOpen, ref } = usePopover()
  const nav = useNavigate()
  return (<div className="pop-wrap" ref={ref}>
    <button type="button" className="icon-btn" aria-label={`Notifications, ${items.length}`} aria-expanded={open} onClick={() => setOpen(!open)}>
      <Bell size={18}/>{items.length > 0 && <span className="badge">{items.length}</span>}</button>
    {open && <div className="pop" role="dialog" aria-label="Notifications"><h4>Notifications</h4>
      {!items.length && <p className="muted" style={{ padding: '4px 10px 12px' }}>You are all caught up.</p>}
      {items.map((n, i) => <div className="note-row" key={i}><span className="bullet" style={{ background: DOT[n.kind] }}/><div><b>{n.title}</b>{n.body && <p>{n.body}</p>}
        {n.to && <button type="button" className="link" onClick={() => { setOpen(false); nav(n.to!) }}>{n.action || 'Open'}</button>}</div></div>)}
    </div>}
  </div>)
}

function AccountMenu({ user, actions, onLogout }: { user: Props['user']; actions: MenuAction[]; onLogout: () => void }) {
  const { open, setOpen, ref } = usePopover()
  return (<div className="pop-wrap" ref={ref}>
    <button type="button" className="avatar-btn" aria-label="Account menu" aria-expanded={open} onClick={() => setOpen(!open)}><span className="avatar">{initials(user.name)}</span><ChevronDown size={15}/></button>
    {open && <div className="pop narrow"><div className="account-id"><b>{user.name}</b><small>{user.detail}</small></div>
      {actions.map(a => <button type="button" className="menu-item" key={a.label} onClick={() => { setOpen(false); a.onClick() }}><a.icon size={16}/>{a.label}</button>)}
      <button type="button" className="menu-item danger" onClick={onLogout}><LogOut size={16}/>Log out</button>
    </div>}
  </div>)
}

export default function Shell({ portal, portalName, nav, user, org, notices = [], accountActions = [], onLogout, children }: Props) {
  const [drawer, setDrawer] = useState(false)
  const { pathname } = useLocation()
  const items = nav.flatMap(g => g.items)
  // The longest matching path wins, so detail pages keep their section highlighted.
  const here = [...items].sort((a, b) => b.to.length - a.to.length).find(i => (i.end ? pathname === i.to : pathname === i.to || pathname.startsWith(i.to + '/')))

  useEffect(() => { setDrawer(false); window.scrollTo(0, 0) }, [pathname])
  useEffect(() => { document.title = `${here?.label ?? portalName} · Crescent Care` }, [here?.label, portalName])
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setDrawer(false) }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])

  return (<div className={'app' + (drawer ? ' drawer-open' : '')} data-portal={portal}>
    <aside className="sidebar" aria-label="Side menu">
      <div className="between" style={{ flexWrap: 'nowrap', padding: '0 4px' }}><Brand sub={portalName}/>
        <button type="button" className="icon-btn sm close" aria-label="Close menu" onClick={() => setDrawer(false)}><X size={16}/></button></div>
      {org && <div className="org-card"><b>{org.name}</b><small>{org.detail}</small></div>}
      <nav aria-label="Main">{nav.map((g, i) => <div className="nav" key={i}>{g.title && <h4>{g.title}</h4>}
        {g.items.map(n => <NavLink key={n.to} to={n.to} end={n.end} onClick={() => setDrawer(false)}><n.icon size={17}/>{n.label}{!!n.count && <span className="count">{n.count}</span>}</NavLink>)}</div>)}</nav>
      <div className="side-foot">
        <Link to="/" className="side-link"><LayoutGrid size={15}/>All portals</Link>
        <div className="side-user"><span className="avatar">{initials(user.name)}</span><div className="grow">{user.name}<small>{user.detail}</small></div>
          <button type="button" className="icon-btn sm" aria-label="Log out" title="Log out" onClick={onLogout}><LogOut size={16}/></button></div>
      </div>
    </aside>
    <div className="scrim" onClick={() => setDrawer(false)}/>
    <div className="workspace">
      <header className="topbar">
        <button type="button" className="icon-btn menu-btn" aria-label="Open menu" aria-expanded={drawer} onClick={() => setDrawer(true)}><Menu size={19}/></button>
        <div className="greet"><small>{greeting()}, {firstName(user.name)}</small><strong>{here?.label ?? portalName}</strong></div>
        <ThemeToggle/><Notifications items={notices}/><AccountMenu user={user} actions={accountActions} onLogout={onLogout}/>
      </header>
      <main className="page"><div className="page-anim" key={pathname}>{children}</div></main>
    </div>
  </div>)
}
