/* Extra provider tools kept from the earlier version: eligibility, rate card and rating. */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, BadgeCheck, ArrowRight } from 'lucide-react'
import { Alert, Card, Field, KV, Meter, PageHead, Status } from '../ui/kit'
import DataTable from '../ui/DataTable'
import { ChartCard, trend } from '../ui/Charts'
import { findPatient, patients, provider, rates, rating, type PatientRecord } from '../data/provider'
import { network, tier, tierTone } from '../data/network'
import { formatCnic, has, pkr } from '../lib/format'

export function Eligibility() {
  const nav = useNavigate()
  const [query, setQuery] = useState('')
  const [result, setResult] = useState<PatientRecord | null | undefined>(undefined)
  const check = (e: React.FormEvent) => {
    e.preventDefault()
    const value = query.trim()
    setResult(findPatient(/^[\d-]+$/.test(value) ? 'nid' : 'card', /^\d{13}$/.test(value) ? formatCnic(value) : value) || null)
  }
  return (<>
    <PageHead title="Check eligibility" sub="Enter the health card number from the patient’s card, or their national ID."/>
    <Card style={{ maxWidth: 640 }}>
      <form className="form" onSubmit={check}>
        <Field label="Health card number or national ID" hint={`Demo: ${patients[0].cards[0].cardNo}`}><input value={query} onChange={e => { setQuery(e.target.value); setResult(undefined) }}/></Field>
        <button className="btn primary" disabled={!query.trim()}><Search size={15}/>Check coverage</button>
      </form>
    </Card>
    {result === null && <Alert tone="bad">No active policy found. Ask the patient to check the number on their card.</Alert>}
    {result && <Card title={result.employee} sub={`Employee ID ${result.employeeId}`} action={<Status value="Active"/>}>
      <div className="stack">
        {result.cards.map(c => <div className="doc-block" key={c.cardNo}><KV items={[['Health card', c.cardNo], ['Policy', c.policy], ['Policy number', c.policyNo], ['Covered', c.people.map(p => `${p.name} (${p.relation})`).join(', ')]]}/></div>)}
        <Alert tone="ok">Cashless treatment is allowed here. Admissions need approval first.</Alert>
        <div className="cluster"><button className="btn primary" onClick={() => nav('/provider/approval', { state: { nationalId: result.nationalId } })}><BadgeCheck size={15}/>Start approval request<ArrowRight size={14}/></button></div>
      </div>
    </Card>}
  </>)
}

export function RateCard() {
  const [query, setQuery] = useState('')
  const rows = rates.filter(r => has(r.procedure, query))
  return (<>
    <PageHead title="Rate card" sub="Package rates agreed with Crescent Care. Bills above these need a reason."/>
    <div className="input-icon" style={{ maxWidth: 380 }}><Search size={16}/><input className="input" aria-label="Search procedures" placeholder="Search a procedure" value={query} onChange={e => setQuery(e.target.value)}/></div>
    <Card flush><DataTable rows={rows} rowKey={r => r.procedure} pageSize={10} emptyTitle="No procedure found" columns={[
      { key: 'p', label: 'Procedure', sort: r => r.procedure, render: r => <span className="strong">{r.procedure}</span> },
      { key: 'r', label: 'Package rate', right: true, sort: r => r.rate, render: r => pkr(r.rate) },
    ]}/></Card>
  </>)
}

export function Rating() {
  const low = [...rating.metrics].sort((a, b) => a.value - b.value)[0]
  const rank = [...network].sort((a, b) => b.score - a.score).findIndex(n => n.name === provider.name) + 1
  return (<>
    <PageHead title="My rating" sub="Crescent Care scores every panel hospital. A higher tier means faster approvals."/>
    <div className="grid wide-right top">
      <Card title="Overall score">
        <div className="score">{rating.score}<small> / 5</small></div>
        <p style={{ margin: '12px 0' }}><span className={'pill dot ' + tierTone(rating.score)}>{tier(rating.score)} tier</span></p>
        <p className="muted small">Ranked {rank} of {network.length} panel providers.</p>
      </Card>
      <Card title="What the score is made of">{rating.metrics.map(m => <div className="limit" key={m.name}><div className="between"><span>{m.name}</span><span>{m.value}%</span></div><Meter value={m.value} warnAt={101} label={m.name}/></div>)}</Card>
    </div>
    <Alert><strong>Biggest chance to improve:</strong> {low.name} is at {low.value}%.</Alert>
    <ChartCard title="Rating over time">{trend(rating.history, { domain: [3, 5] })}</ChartCard>
  </>)
}
