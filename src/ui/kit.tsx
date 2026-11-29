import { useEffect, useId, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X, Check, ChevronDown, Inbox, CheckCircle2, Info, AlertTriangle, AlertCircle } from 'lucide-react'

export function PageHead({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) {
  return <header className="page-head"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{children && <div className="cluster">{children}</div>}</header>
}

export function Card({ title, sub, action, flush, className = '', style, children }: { title?: ReactNode; sub?: ReactNode; action?: ReactNode; flush?: boolean; className?: string; style?: CSSProperties; children: ReactNode }) {
  return (<section className={`card ${flush ? 'flush' : ''} ${className}`} style={style}>
    {(title || action) && <div className="card-head"><div>{title && <h3>{title}</h3>}{sub && <p>{sub}</p>}</div>{action}</div>}
    {children}
  </section>)
}

export type StatTone = 'green' | 'amber' | 'indigo' | 'rose' | 'sky' | 'violet'
export function Stat({ label, value, hint, icon: Icon, tone = 'green', index = 0, onClick }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ElementType; tone?: StatTone; index?: number; onClick?: () => void }) {
  const Tag = onClick ? 'button' : 'div'
  return (<Tag className={`stat t-${tone}`} style={{ animationDelay: `${index * 35}ms` }} onClick={onClick} type={onClick ? 'button' : undefined}>
    {Icon && <span className="ico"><Icon size={18}/></span>}
    <span className="label">{label}</span><span className="value">{value}</span>{hint && <span className="hint">{hint}</span>}
  </Tag>)
}

const TONES: Record<string, string> = {
  Paid: 'ok', Active: 'ok', Approved: 'ok', Done: 'ok', Healthy: 'ok',
  'Valid Claim': 'info', 'Pre-Authorization': 'violet', Requirement: 'warn', 'Rejected Claim': 'bad', Rejected: 'bad',
  'With claims department': 'info', Submitted: 'info', Pending: 'warn', 'Pending insurer': 'warn', 'Pending approval': 'violet',
  'Pending review': 'warn', 'Bridge funding': 'info', 'In payment': 'info', Returned: 'bad',
  'Payment on hold': 'bad', 'Payment being redone': 'warn', 'Running low': 'warn', Overdrawn: 'bad', Suspended: 'bad', Disabled: 'bad', Removed: 'bad',
  'Awaiting finance head': 'warn', 'Awaiting selection': 'violet', 'Not approved': 'bad', 'Under review': 'warn', 'Under process': 'info',
}
export function Status({ value }: { value: string }) {
  const label = value.charAt(0).toUpperCase() + value.slice(1)
  return <span className={`pill dot ${TONES[label] ?? ''}`}>{label}</span>
}

export function Tabs<T extends string>({ items, value, onChange, label }: { items: { id: T; label: string; count?: number }[]; value: T; onChange: (id: T) => void; label: string }) {
  return (<div className="tabs" role="tablist" aria-label={label}>{items.map(t =>
    <button key={t.id} type="button" role="tab" aria-selected={value === t.id} className={value === t.id ? 'on' : ''} onClick={() => onChange(t.id)}>
      {t.label}{t.count !== undefined && <span className="count">{t.count}</span>}</button>)}</div>)
}

export function Field({ label, required, hint, error, children }: { label: string; required?: boolean; hint?: ReactNode; error?: string; children: ReactNode }) {
  return (<label className="field"><span>{label}{required && <span className="req" aria-hidden> *</span>}</span>{children}
    {hint && <span className="hint">{hint}</span>}{error && <span className="error">{error}</span>}</label>)
}

type Option = string | { value: string; label: string }
export function Select({ value, onChange, options, ...rest }: { value: string; onChange: (v: string) => void; options: Option[]; 'aria-label'?: string; className?: string }) {
  return (<select {...rest} value={value} onChange={e => onChange(e.target.value)}>{options.map(o => {
    const opt = typeof o === 'string' ? { value: o, label: o } : o
    return <option key={opt.value} value={opt.value}>{opt.label}</option>
  })}</select>)
}

export function Modal({ title, sub, onClose, footer, size, children }: { title: ReactNode; sub?: ReactNode; onClose: () => void; footer?: ReactNode; size?: 'sm' | 'lg'; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  const id = useId()

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    ref.current?.focus()
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current()
      if (e.key !== 'Tab' || !ref.current) return
      // Keep keyboard focus inside the dialog.
      const f = ref.current.querySelectorAll<HTMLElement>('button:not(:disabled), [href], input:not(:disabled), select, textarea')
      if (!f.length) return
      const first = f[0], last = f[f.length - 1]
      if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; before?.focus?.() }
  }, [])

  // Render inside the portal root so the dialog keeps that portal's accent colour.
  const host = document.querySelector('[data-portal]') || document.body
  return createPortal(<div className="overlay" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
    <div ref={ref} tabIndex={-1} className={`modal ${size || ''}`} role="dialog" aria-modal="true" aria-labelledby={id}>
      <div className="modal-head"><div><h2 id={id}>{title}</h2>{sub && <p>{sub}</p>}</div>
        <button type="button" className="icon-btn sm" aria-label="Close" onClick={onClose}><X size={16}/></button></div>
      <div className="modal-body">{children}</div>
      {footer && <div className="modal-foot">{footer}</div>}
    </div></div>, host)
}

/* Toasts: call toast('Saved') from anywhere. */
type Toast = { id: number; text: string; tone: 'ok' | 'info' }
let push: ((t: Toast) => void) | null = null
let seq = 0
export const toast = (text: string, tone: Toast['tone'] = 'ok') => push?.({ id: ++seq, text, tone })

export function Toaster() {
  const [list, setList] = useState<Toast[]>([])
  useEffect(() => {
    push = t => { setList(l => [...l.slice(-2), t]); setTimeout(() => setList(l => l.filter(x => x.id !== t.id)), 3800) }
    return () => { push = null }
  }, [])
  return <div className="toasts" role="status" aria-live="polite">{list.map(t =>
    <div key={t.id} className={`toast ${t.tone}`}>{t.tone === 'ok' ? <CheckCircle2 size={17}/> : <Info size={17}/>}{t.text}</div>)}</div>
}

export function Alert({ tone = 'info', children }: { tone?: 'info' | 'ok' | 'warn' | 'bad'; children: ReactNode }) {
  const Icon = tone === 'bad' ? AlertCircle : tone === 'warn' ? AlertTriangle : tone === 'ok' ? CheckCircle2 : Info
  return <div className={`alert ${tone}`} role={tone === 'bad' ? 'alert' : undefined}><Icon size={16}/><div>{children}</div></div>
}

export function Empty({ title, text, icon: Icon = Inbox, children }: { title: string; text?: string; icon?: ElementType; children?: ReactNode }) {
  return <div className="empty"><span className="tile-icon"><Icon size={24}/></span><b>{title}</b>{text && <p>{text}</p>}{children}</div>
}

export function Success({ title, children, actions }: { title: string; children?: ReactNode; actions?: ReactNode }) {
  return <div className="success" role="status"><span className="mark"><Check size={30} strokeWidth={3}/></span><h2>{title}</h2><div className="muted">{children}</div>{actions && <div className="cluster">{actions}</div>}</div>
}

export function KV({ items }: { items: [string, ReactNode][] }) {
  return <dl className="kv">{items.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
}

export function Accordion({ title, children }: { title: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (<div className={'accordion' + (open ? ' open' : '')}>
    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>{title}<ChevronDown size={18} className="chev"/></button>
    {open && <div className="accordion-body">{children}</div>}</div>)
}

export function Meter({ value, warnAt = 80, label }: { value: number; warnAt?: number; label?: string }) {
  const v = Math.max(0, Math.min(100, value))
  return <div className="meter" role="progressbar" aria-label={label} aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100}><i className={v >= warnAt ? 'high' : ''} style={{ width: v + '%' }}/></div>
}

/** Circular gauge that animates up to its value. */
export function Ring({ value, label, sub, size = 118, color = 'var(--acc)' }: { value: number; label: string; sub?: ReactNode; size?: number; color?: string }) {
  const r = size / 2 - 7
  const c = 2 * Math.PI * r
  const [shown, setShown] = useState(0)
  useEffect(() => { const t = setTimeout(() => setShown(Math.max(0, Math.min(100, value))), 60); return () => clearTimeout(t) }, [value])
  return (<div className="ring">
    <svg width={size} height={size} role="img" aria-label={`${label}: ${value}%`}>
      <circle className="track" cx={size / 2} cy={size / 2} r={r}/>
      <circle className="val" cx={size / 2} cy={size / 2} r={r} stroke={color} strokeDasharray={c} strokeDashoffset={c - (c * shown) / 100}/>
    </svg>
    <span className="center" style={{ height: size }}>{value}%</span>
    <span className="cap">{label}{sub && <small>{sub}</small>}</span></div>)
}

export function Steps({ steps, current }: { steps: string[]; current: number }) {
  return (<ol className="steps">{steps.map((s, i) =>
    <li key={s} className={i < current ? 'done' : i === current ? 'now' : ''} aria-current={i === current ? 'step' : undefined} title={s}>
      <span>{i < current ? <Check size={16} strokeWidth={3}/> : i + 1}</span><em>{s}</em></li>)}</ol>)
}
