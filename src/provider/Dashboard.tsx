import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Files, BadgeCheck, Banknote, Hourglass, Coins, ClipboardCheck, XCircle, FileQuestion, MapPin, ArrowRight, ReceiptText } from 'lucide-react'
import { Stat, type StatTone } from '../ui/kit'
import { ChartCard, bars, combo, trend } from '../ui/Charts'
import { provider, providerClaims } from '../data/provider'
import { monthName, num, pkr, pkrShort, sum } from '../lib/format'

function Clock() {
  const [now, setNow] = useState(new Date())
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t) }, [])
  return (<div className="hero-panel">
    <span className="clock">{now.toLocaleTimeString('en-GB')}</span>
    <small>{now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</small>
    <small style={{ marginTop: 10, fontWeight: 700, color: '#fff' }}>{provider.name}</small>
    <small><MapPin size={12} style={{ verticalAlign: -1 }}/> {provider.address}</small>
  </div>)
}

/** The twelve months ending November 2026. */
const MONTH_KEYS = Array.from({ length: 12 }, (_, i) => (i === 0 ? '2025-12' : '2026-' + String(i).padStart(2, '0')))

export default function ProviderDashboard() {
  const nav = useNavigate()
  const of = (s: string) => providerClaims.filter(c => c.status === s)
  const paid = of('Paid'), open = of('Valid Claim')
  const months = MONTH_KEYS.map(key => {
    const rows = providerClaims.filter(c => c.received.startsWith(key))
    return { m: `${monthName(Number(key.slice(5)) - 1)} ${key.slice(2, 4)}`, Payable: sum(rows.filter(c => c.status !== 'Rejected Claim'), c => c.amount), Claims: rows.length }
  })
  const tiles: [string, string, typeof Files, StatTone, string?, string?][] = [
    ['Total claims', num(providerClaims.length), Files, 'indigo', undefined, 'all'],
    ['Paid claims', num(paid.length), BadgeCheck, 'green', undefined, 'paid'],
    ['Paid amount', pkrShort(sum(paid, c => c.paid)), Banknote, 'green', pkr(sum(paid, c => c.paid)), 'paid'],
    ['Outstanding claims', num(open.length), Hourglass, 'amber', undefined, 'outstanding'],
    ['Outstanding amount', pkrShort(sum(open, c => c.amount)), Coins, 'amber', pkr(sum(open, c => c.amount)), 'outstanding'],
    ['Pre-authorization cases', num(of('Pre-Authorization').length), ClipboardCheck, 'violet', undefined, 'preauth'],
    ['Rejected cases', num(of('Rejected Claim').length), XCircle, 'rose', undefined, 'rejected'],
    ['Requirement claims', num(of('Requirement').length), FileQuestion, 'sky', undefined, 'requirement'],
  ]
  return (<>
    <section className="hero">
      <div style={{ flex: '1 1 320px' }}>
        <span className="eyebrow">Provider code {provider.code}</span>
        <h1>Welcome to your provider desk</h1>
        <p>Follow your hospital’s claims, ask the insurer to approve treatment before admission, and send bills for treated patients.</p>
        <div className="cluster">
          <button className="btn" onClick={() => nav('/provider/approval')}>New approval request<ArrowRight size={15}/></button>
          <button className="btn glass" onClick={() => nav('/provider/bills', { state: { tab: 'submit' } })}><ReceiptText size={15}/>Submit a bill</button>
        </div>
      </div>
      <Clock/>
    </section>
    <div className="stats four">{tiles.map(([label, value, icon, tone, hint, tab], i) =>
      <Stat key={label} index={i} label={label} value={value} icon={icon} tone={tone} hint={hint || 'View in reports'} onClick={() => nav('/provider/reports', { state: { tab } })}/>)}</div>
    <div className="grid cols-2">
      <ChartCard title="Payable amount by month" sub="Past 12 months, PKR">{bars(months, { x: 'm', keys: ['Payable'], fmt: pkr })}</ChartCard>
      <ChartCard title="Claims reported by month" sub="Past 12 months">{trend(months, { keys: ['Claims'], area: true })}</ChartCard>
    </div>
    <ChartCard title="Payable amount and claims reported" sub="Both measures together, past 12 months" height={270}>{combo(months, { bar: 'Payable', line: 'Claims', barFmt: pkr })}</ChartCard>
  </>)
}
