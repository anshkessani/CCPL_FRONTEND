import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { HeartPulse, Building2, Stethoscope, Landmark, ArrowRight, Phone, Check } from 'lucide-react'
import { Brand } from './ui/Brand'
import ThemeToggle from './ui/Theme'
import { HELPLINE } from './data/common'

const PORTALS = [
  { to: '/member', key: 'member', name: 'Member Portal', icon: HeartPulse, text: 'For insured employees', points: ['Insurance cards and limits', 'Family cover at a glance', 'Submit and track claims'] },
  { to: '/client', key: 'hr', name: 'HR Portal', icon: Building2, text: 'For employer HR teams', points: ['Programme dashboard', 'Filterable reports and exports', 'Panel lists and claim forms'] },
  { to: '/provider', key: 'provider', name: 'Provider Portal', icon: Stethoscope, text: 'For hospitals and clinics', points: ['Claims by status', 'Approval before admission', 'Submit and follow bills'] },
  { to: '/partner', key: 'partner', name: 'Partner Portal', icon: Landmark, text: 'For insurer teams', points: ['Claims pool health', 'Maker-checker decisions', 'Bridge funding requests'] },
]
const FLOW = [
  ['Claim arrives', 'From a hospital or a member'], ['It is checked', 'The claims department validates it'],
  ['Insurer decides', 'Approve, fund or send back'], ['It gets paid', 'Finance pays and reports back'],
]

export default function Landing() {
  useEffect(() => { document.title = 'Crescent Care · Health insurance portals' }, [])
  return (<div className="landing">
    <span className="orb o1"/><span className="orb o2"/><span className="orb o3"/>
    <header className="l-wrap l-nav">
      <Brand size={44}/>
      <div className="cluster">
        <a className="l-pill" href={'tel:' + HELPLINE.replace(/\s/g, '')}><Phone size={14}/><span className="long">24/7 helpline </span>{HELPLINE}</a>
        <ThemeToggle/>
      </div>
    </header>
    <main className="l-wrap">
      <section className="l-hero">
        <span className="l-pill"><span className="live"/>Health insurance administration</span>
        <h1>Care that moves <span>clearly, from claim to payment</span></h1>
        <p>Members, employers, hospitals and insurers each get a focused workspace, so everyone can see where a claim stands and what happens next.</p>
      </section>
      <section className="l-grid" aria-label="Choose your portal">
        {PORTALS.map((p, i) => <Link key={p.key} to={p.to} className="l-tile" data-portal={p.key} style={{ animationDelay: `${150 + i * 90}ms` }}>
          <span className="l-ic"><p.icon size={25}/></span>
          <h2>{p.name}</h2><p>{p.text}</p>
          <ul>{p.points.map(x => <li key={x}><Check size={14}/>{x}</li>)}</ul>
          <span className="l-go">Sign in<ArrowRight size={16}/></span>
        </Link>)}
      </section>
      <section className="l-flow"><h3>How a claim travels</h3>
        <ol>{FLOW.map(([title, text], i) => <li key={title}><i>{i + 1}</i><div><b>{title}</b>{text}</div></li>)}</ol></section>
    </main>
    <footer className="l-wrap l-foot">Crescent Care demo. All people, organisations and figures shown are sample data.</footer>
  </div>)
}
