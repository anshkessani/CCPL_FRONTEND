import { useEffect, useState, type ElementType, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Eye, EyeOff, Lock } from 'lucide-react'
import { Brand } from './Brand'
import ThemeToggle from './Theme'
import { Field } from './kit'
import type { PortalKey } from '../lib/session'

type Props = { portal: PortalKey; name: string; headline: string; lede: string; points: { icon: ElementType; text: string }[]; children: ReactNode }

/** Split-screen frame shared by every sign-in page. */
export default function AuthLayout({ portal, name, headline, lede, points, children }: Props) {
  useEffect(() => { document.title = `Sign in · ${name} · Crescent Care` }, [name])
  return (<div className="auth" data-portal={portal}>
    <aside className="auth-aside">
      <span className="orb o1"/><span className="orb o3"/>
      <Brand sub={name}/>
      <div><h2>{headline}</h2><p className="lede">{lede}</p>
        <ul className="auth-points">{points.map((p, i) => <li key={p.text} style={{ animationDelay: `${150 + i * 90}ms` }}><span><p.icon size={15}/></span>{p.text}</li>)}</ul></div>
      <small className="foot" style={{ opacity: .6 }}>Demo environment. All people and figures are sample data.</small>
    </aside>
    <main className="auth-main">
      <div className="auth-tools"><Link to="/" className="btn sm ghost"><ArrowLeft size={15}/>All portals</Link><ThemeToggle/></div>
      <div className="auth-box">{children}</div>
    </main>
  </div>)
}

export function PasswordField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [show, setShow] = useState(false)
  return (<Field label="Password"><span className="input-icon"><Lock size={16}/>
    <input className="has-suffix" type={show ? 'text' : 'password'} value={value} onChange={e => onChange(e.target.value)} autoComplete="current-password"/>
    <button type="button" className="icon-btn sm suffix" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}>{show ? <EyeOff size={15}/> : <Eye size={15}/>}</button>
  </span></Field>)
}
