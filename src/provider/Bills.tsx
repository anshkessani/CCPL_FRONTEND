import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Search, Send, SearchX } from 'lucide-react'
import { Alert, Card, Empty, Field, KV, PageHead, Status, Success, Tabs, toast } from '../ui/kit'
import DataTable from '../ui/DataTable'
import Upload from '../ui/Upload'
import { bills, providerClaims, canBill, submitBill, type Bill, type ProviderClaim } from '../data/provider'
import { fmtDate, fmtDateTime, has, pkr } from '../lib/format'
import { useHistoryFilters } from './HistoryFilters'

function SubmittedBills() {
  const { rows, panel } = useHistoryFilters(bills, b => b.on)
  return (<Card flush>
    {panel}
    <DataTable rows={rows} rowKey={b => b.id} pageSize={10} emptyTitle="No bills found" columns={[
      { key: 'row', label: '#', render: (_, i) => i + 1 },
      { key: 'no', label: 'Claim number', sort: b => b.claimNo, render: b => <span className="strong">{b.claimNo}</span> },
      { key: 'amount', label: 'Amount', right: true, sort: b => b.amount, render: b => pkr(b.amount) },
      { key: 'patient', label: 'Patient name', sort: b => b.patient, render: b => b.patient },
      { key: 'by', label: 'Submitted by', render: b => b.by },
      { key: 'on', label: 'Submitted on', sort: b => b.on, render: b => fmtDateTime(b.on) },
      { key: 'status', label: 'Status', render: b => <Status value={b.status}/> },
    ]}/>
  </Card>)
}

function BillForm({ claim, onDone, onCancel }: { claim: ProviderClaim; onDone: (b: Bill) => void; onCancel: () => void }) {
  const [amount, setAmount] = useState(String(claim.amount))
  const [files, setFiles] = useState<File[]>([])
  const ok = Number(amount) > 0 && files.length > 0
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!ok) return
    const bill = submitBill(claim, Number(amount))
    if (bill) { toast('Bill sent to the insurer'); onDone(bill) }
  }
  return (<Card title={`Bill for claim ${claim.no}`} sub="Check the claim, then attach the bill.">
    <form className="form tab-panel" onSubmit={submit}>
      <KV items={[['Patient', `${claim.patient} (${claim.relation})`], ['Insured', claim.insured], ['Policy number', claim.policyNo], ['Diagnosis', claim.diagnosis], ['Treatment period', `${fmtDate(claim.from)} to ${fmtDate(claim.to)}`], ['Claim status', <Status value={claim.status}/>]]}/>
      <div style={{ maxWidth: 300 }}><Field label="Bill amount (PKR)" required><input type="number" min="1" value={amount} onChange={e => setAmount(e.target.value)}/></Field></div>
      {Number(amount) > claim.amount && <Alert tone="warn">This is above the claim amount of {pkr(claim.amount)}. The insurer may ask for a reason.</Alert>}
      <Upload files={files} setFiles={setFiles} label="Attach the itemised bill"/>
      <div className="cluster"><button className="btn primary" disabled={!ok}><Send size={15}/>Submit bill</button><button type="button" className="btn" onClick={onCancel}>Choose another claim</button>
        {!ok && <span className="muted small">Enter an amount and attach the bill to continue.</span>}</div>
    </form>
  </Card>)
}

function Submission({ onViewBills }: { onViewBills: () => void }) {
  const [by, setBy] = useState<'name' | 'no'>('name')
  const [query, setQuery] = useState('')
  const [chosen, setChosen] = useState<ProviderClaim | null>(null)
  const [sent, setSent] = useState<Bill | null>(null)
  const open = providerClaims.filter(canBill)
  const matches = query.trim() ? open.filter(c => has(by === 'name' ? c.patient : c.no, query)) : []
  const reset = () => { setChosen(null); setSent(null); setQuery('') }

  if (sent) return (<Card><Success title="Bill submitted" actions={<><button className="btn" onClick={reset}>Submit another</button><button className="btn primary" onClick={onViewBills}>View submitted bills</button></>}>
    {pkr(sent.amount)} for claim <strong>{sent.claimNo}</strong> ({sent.patient}) is now with the insurer.</Success></Card>)
  if (chosen) return <BillForm claim={chosen} onDone={setSent} onCancel={() => setChosen(null)}/>

  return (<Card title="Find the claim" sub="Accepted claims that have no bill yet">
    <div className="stack">
      <div className="chips" role="radiogroup" aria-label="Search by">
        {([['name', 'Patient name'], ['no', 'Claim number']] as const).map(([id, label]) => <button type="button" role="radio" aria-checked={by === id} key={id} className={'chip' + (by === id ? ' on' : '')} onClick={() => { setBy(id); setQuery('') }}>{label}</button>)}
      </div>
      <div className="input-icon" style={{ maxWidth: 460 }}><Search size={16}/><input className="input" aria-label={by === 'name' ? 'Search by patient name' : 'Search by claim number'} placeholder={by === 'name' ? 'Type a patient name' : 'Type a claim number'} value={query} onChange={e => setQuery(e.target.value)}/></div>
      {!query.trim() && <p className="muted small">{open.length} claims are ready to bill. Results appear as you type.</p>}
      {query.trim() && !matches.length && <Empty icon={SearchX} title="No patient found" text="No claim ready for billing matches your search."/>}
      {!!matches.length && <div className="list">{matches.slice(0, 8).map(c => <button type="button" className="row-item" key={c.no} onClick={() => setChosen(c)}>
        <div className="grow"><b>{c.patient}</b><small>{c.no} · {c.diagnosis} · received {fmtDate(c.received)}</small></div>
        <div className="end"><b>{pkr(c.amount)}</b><Status value={c.status}/></div></button>)}
        {matches.length > 8 && <p className="muted small">Showing 8 of {matches.length}. Keep typing to narrow the list.</p>}</div>}
    </div>
  </Card>)
}

export default function Bills() {
  const start = (useLocation().state as { tab?: 'submit' } | null)?.tab
  const [tab, setTab] = useState<'list' | 'submit'>(start || 'list')
  return (<>
    <PageHead title="Bills" sub="Send the bill for a treated patient and follow its progress."/>
    <Tabs label="Bills" value={tab} onChange={setTab} items={[{ id: 'list', label: 'Submitted Bills', count: bills.length }, { id: 'submit', label: 'Bills Submission' }]}/>
    <div className="tab-panel" key={tab}>{tab === 'list' ? <SubmittedBills/> : <Submission onViewBills={() => setTab('list')}/>}</div>
  </>)
}
