import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Plus, Eye, Trash2, Upload as UploadIcon, Send } from 'lucide-react'
import { Alert, Card, Field, Modal, PageHead, Select, Status, Success, Tabs } from '../ui/kit'
import DataTable, { Filters, useFilters } from '../ui/DataTable'
import { SubmissionView, ProcessedClaimView, type ProcessedView } from './ClaimViews'
import { member, policies, policyById, policyLabel, personIn, processed, submissions, nextSubmissionRef, DOC_TYPES, type DocType, type Submission, type ProcessedClaim } from '../data/member'
import { CLAIM_STATUSES } from '../data/common'
import { fmtDate, has, isoNow, pkr } from '../lib/format'
import { commit } from '../lib/store'

type Row = { key: number; type: DocType; file: File | null }
let rowKey = 0
const blankRow = (): Row => ({ key: ++rowKey, type: 'Invoice', file: null })

function ClaimForm({ policyId, onDone, onCancel }: { policyId: string; onDone: (ref: string) => void; onCancel: () => void }) {
  const [rows, setRows] = useState<Row[]>([blankRow()])
  const [amount, setAmount] = useState('')
  const [tried, setTried] = useState(false)
  const missingFile = rows.some(r => !r.file)
  const badAmount = !(Number(amount) > 0)
  const update = (key: number, patch: Partial<Row>) => setRows(list => list.map(r => (r.key === key ? { ...r, ...patch } : r)))

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (missingFile || badAmount) return
    const ref = nextSubmissionRef()
    submissions.unshift({
      ref, policyId, claimant: member.name, employeeId: member.employeeId, cnic: member.cnic, date: isoNow(), amount: Number(amount),
      docs: rows.map(r => ({ type: r.type, name: r.file!.name, url: URL.createObjectURL(r.file!) })),
    })
    commit()
    onDone(ref)
  }

  return (<form className="form tab-panel" onSubmit={submit} noValidate>
    <div className="stack" style={{ gap: 12 }}>
      <div className="between"><strong>Documents</strong><span className="muted small">Add one row for each file</span></div>
      {rows.map((r, i) => <div className="doc-block" key={r.key}><div className="doc-row">
        <span className="n">{i + 1}</span>
        <select className="input" aria-label={`File type, document ${i + 1}`} value={r.type} onChange={e => update(r.key, { type: e.target.value as DocType })}>{DOC_TYPES.map(t => <option key={t}>{t}</option>)}</select>
        <label className="file-pick file-cell">
          <span className="btn sm"><UploadIcon size={14}/>Choose File</span>
          <input className="sr-only" type="file" accept="image/*,.pdf" aria-label={`Choose file, document ${i + 1}`} onChange={e => update(r.key, { file: e.target.files?.[0] || null })}/>
          <span className="name">{r.file ? r.file.name : 'No file chosen'}</span>
        </label>
        <button type="button" className="icon-btn sm" aria-label={`Remove document ${i + 1}`} disabled={rows.length === 1} onClick={() => setRows(rows.filter(x => x.key !== r.key))}><Trash2 size={14}/></button>
      </div></div>)}
      <button type="button" className="btn sm" style={{ alignSelf: 'flex-start' }} onClick={() => setRows([...rows, blankRow()])}><Plus size={14}/>Add another document</button>
    </div>
    <div style={{ maxWidth: 320 }}><Field label="Claim amount (PKR)" required><input type="number" min="1" inputMode="numeric" placeholder="0" value={amount} onChange={e => setAmount(e.target.value)}/></Field></div>
    {tried && (missingFile || badAmount) && <Alert tone="bad">{missingFile ? 'Choose a file for every document row. ' : ''}{badAmount ? 'Enter the claim amount.' : ''}</Alert>}
    <div className="cluster"><button type="submit" className="btn primary"><Send size={15}/>Submit Claim</button><button type="button" className="btn" onClick={onCancel}>Cancel</button></div>
  </form>)
}

function SubmittedTab({ policyId }: { policyId: string }) {
  const f = useFilters({ ref: '', date: '' })
  const [view, setView] = useState<Submission | null>(null)
  const rows = submissions.filter(s => s.claimant === member.name && s.policyId === policyId && has(s.ref, f.applied.ref) && (!f.applied.date || s.date.startsWith(f.applied.date)))
  return (<Card flush>
    <Filters active={f.active} onClear={f.clear}>
      <Field label="Reference number"><input value={f.draft.ref} onChange={e => f.set('ref')(e.target.value)}/></Field>
      <Field label="Date"><input type="date" value={f.draft.date} onChange={e => f.set('date')(e.target.value)}/></Field>
    </Filters>
    <DataTable rows={rows} rowKey={s => s.ref} emptyTitle="No submitted claims" emptyText="Claims that are still with the insurer appear here." columns={[
      { key: 'ref', label: 'Reference number', sort: s => s.ref, render: s => <span className="strong">{s.ref}</span> },
      { key: 'date', label: 'Date', sort: s => s.date, render: s => fmtDate(s.date) },
      { key: 'docs', label: 'Documents', right: true, render: s => s.docs.length },
      { key: 'amount', label: 'Amount', right: true, sort: s => s.amount, render: s => pkr(s.amount) },
      { key: 'view', label: 'Action', right: true, render: s => <button className="btn sm" onClick={() => setView(s)}><Eye size={14}/>View</button> },
    ]}/>
    {view && <SubmissionView s={view} onClose={() => setView(null)}/>}
  </Card>)
}

const toView = (c: ProcessedClaim): ProcessedView => {
  const policy = policyById(c.policyId)
  const person = personIn(policy, c.personId)!
  return { ...c, name: person.name, relation: person.relation, age: person.age, cnic: member.cnic, policyNo: policy.no }
}

function ProcessedTab({ policyId }: { policyId: string }) {
  const f = useFilters({ name: '', no: '', date: '', status: '' })
  const [view, setView] = useState<ProcessedView | null>(null)
  const rows = processed.filter(c => c.policyId === policyId).map(toView).filter(c =>
    has(c.name, f.applied.name) && has(c.no, f.applied.no) && (!f.applied.date || c.date === f.applied.date) && (!f.applied.status || c.status === f.applied.status))
  return (<Card flush>
    <Filters active={f.active} onClear={f.clear}>
      <Field label="Patient name"><input value={f.draft.name} onChange={e => f.set('name')(e.target.value)}/></Field>
      <Field label="Claim number"><input value={f.draft.no} onChange={e => f.set('no')(e.target.value)}/></Field>
      <Field label="Date"><input type="date" value={f.draft.date} onChange={e => f.set('date')(e.target.value)}/></Field>
      <Field label="Claim status"><Select value={f.draft.status} onChange={f.set('status')} options={[{ value: '', label: 'All statuses' }, ...CLAIM_STATUSES]}/></Field>
    </Filters>
    <DataTable rows={rows} rowKey={c => c.no} defaultSort={{ key: 'date', desc: true }} emptyTitle="No processed claims" columns={[
      { key: 'name', label: 'Patient name', sort: c => c.name, render: c => <span className="strong">{c.name}</span> },
      { key: 'relation', label: 'Relation', render: c => c.relation },
      { key: 'date', label: 'Date', sort: c => c.date, render: c => fmtDate(c.date) },
      { key: 'no', label: 'Claim number', sort: c => c.no, render: c => c.no },
      { key: 'amount', label: 'Amount', right: true, sort: c => c.payable, render: c => pkr(c.payable) },
      { key: 'status', label: 'Status', render: c => <Status value={c.status}/> },
      { key: 'view', label: 'Action', right: true, render: c => <button className="btn sm" onClick={() => setView(c)}><Eye size={14}/>View</button> },
    ]}/>
    {view && <ProcessedClaimView c={view} onClose={() => setView(null)}/>}
  </Card>)
}

export default function Claims() {
  const state = (useLocation().state || {}) as { add?: boolean; tab?: 'submitted' | 'processed' }
  const [policyId, setPolicyId] = useState(policies[0].id)
  const [adding, setAdding] = useState(!!state.add)
  const [tab, setTab] = useState<'submitted' | 'processed'>(state.tab || 'submitted')
  const [sent, setSent] = useState('')
  const count = (list: { policyId: string }[]) => list.filter(x => x.policyId === policyId).length

  return (<>
    <PageHead title="My claims" sub="Submit a reimbursement claim and follow it until it is settled.">
      <div style={{ minWidth: 'min(100%, 340px)' }}><Field label="Policy"><Select value={policyId} onChange={setPolicyId} options={policies.map(p => ({ value: p.id, label: policyLabel(p) }))}/></Field></div>
    </PageHead>

    <Card title="New reimbursement claim" sub={`Refunds are paid to ${member.bank}.`}>
      <div className="stack">
        <div className="between" style={{ alignItems: 'flex-end' }}>
          <div style={{ flex: '1 1 260px', maxWidth: 420 }}><Field label="Claimant name"><input value={member.name} readOnly/></Field></div>
          {!adding && <button className="btn primary" onClick={() => setAdding(true)}><Plus size={16}/>Add Claim</button>}
        </div>
        {adding && <ClaimForm key={policyId} policyId={policyId} onCancel={() => setAdding(false)} onDone={ref => { setAdding(false); setTab('submitted'); setSent(ref) }}/>}
      </div>
    </Card>

    <Tabs label="Claim lists" value={tab} onChange={setTab} items={[
      { id: 'submitted', label: 'Submitted', count: count(submissions.filter(s => s.claimant === member.name)) },
      { id: 'processed', label: 'Processed', count: count(processed) },
    ]}/>
    <div className="tab-panel" key={tab + policyId}>{tab === 'submitted' ? <SubmittedTab policyId={policyId}/> : <ProcessedTab policyId={policyId}/>}</div>

    {sent && <Modal title="Claim submitted" size="sm" onClose={() => setSent('')}>
      <Success title={sent} actions={<button className="btn primary" onClick={() => setSent('')}>Done</button>}>Keep this reference number. The claim is now in your Submitted list.</Success>
    </Modal>}
  </>)
}
