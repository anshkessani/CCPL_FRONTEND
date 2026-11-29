import { useState } from 'react'
import { MapPin, Search, Navigation } from 'lucide-react'
import { Card, Empty, PageHead } from '../ui/kit'
import { hospitals } from '../data/network'
import { has } from '../lib/format'

export function FindCare() {
  const [query, setQuery] = useState('')
  const [cashless, setCashless] = useState(true)
  const [service, setService] = useState('All')
  const services = ['All', ...Array.from(new Set(hospitals.flatMap(h => h.services)))]
  const rows = hospitals.filter(h => (!cashless || h.cashless) && (service === 'All' || h.services.includes(service)) && has(`${h.name} ${h.area} ${h.services.join(' ')}`, query))
  return (<>
    <PageHead title="Find care" sub="Panel hospitals bill the insurer directly, so you pay nothing at the desk."/>
    <div className="between">
      <div className="input-icon" style={{ flex: '1 1 260px', maxWidth: 420 }}><Search size={16}/><input className="input" aria-label="Search hospitals" placeholder="Search by name, area or service" value={query} onChange={e => setQuery(e.target.value)}/></div>
      <label className="check"><input type="checkbox" checked={cashless} onChange={e => setCashless(e.target.checked)}/>Cashless only</label>
    </div>
    <div className="chips">{services.map(s => <button key={s} className={'chip' + (service === s ? ' on' : '')} aria-pressed={service === s} onClick={() => setService(s)}>{s}</button>)}</div>
    {!rows.length && <Card><Empty icon={Search} title="Nothing matches" text="Try another service or turn off Cashless only."/></Card>}
    <div className="people">{rows.map((h, i) => <Card key={h.name} className="person" style={{ animationDelay: `${i * 50}ms` }}>
      <div className="person-head"><span className="tile-icon"><MapPin size={20}/></span><div><b>{h.name}</b><small>{h.area}</small></div></div>
      <div className="chips"><span className={'pill dot ' + (h.cashless ? 'ok' : 'warn')}>{h.cashless ? 'Cashless' : 'Pay and claim'}</span>{h.services.map(s => <span className="pill" key={s}>{s}</span>)}</div>
      <a className="btn sm" style={{ marginTop: 'auto' }} target="_blank" rel="noreferrer" href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${h.name}, ${h.area}`)}><Navigation size={14}/>Get directions</a>
    </Card>)}</div>
  </>)
}

const TERMS: { title: string; rows: [string, string][] }[] = [
  { title: 'What you pay', rows: [['Outpatient co-pay', '10% of bill'], ['Hospital room limit', 'PKR 12,000 per day'], ['Panel hospitals', 'No payment at the desk'], ['Non-panel hospitals', 'Pay first, claim a refund']] },
  { title: 'Waiting periods and exclusions', rows: [['Maternity', 'After 10 months of cover'], ['Existing conditions', 'After 12 months of cover'], ['Not covered', 'Cosmetic surgery, fertility treatment, treatment abroad']] },
]
export function CoverTerms() {
  return (<>
    <PageHead title="Cover terms" sub="What you pay, when benefits start, and what is not covered."/>
    <div className="grid cols-2">{TERMS.map(t => <Card key={t.title} title={t.title}>
      <div className="list">{t.rows.map(([k, v]) => <div className="row-item" key={k}><span className="grow muted">{k}</span><strong style={{ textAlign: 'right' }}>{v}</strong></div>)}</div>
    </Card>)}</div>
  </>)
}
