import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Search, ArrowLeft, ArrowRight, Send, Plus, Trash2, Upload as UploadIcon } from 'lucide-react'
import { Alert, Card, Field, PageHead, Select, Steps, Success, Tabs } from '../ui/kit'
import DataTable from '../ui/DataTable'
import { approvals, findPatient, patients, provider, providerUser, submitApproval, type PatientRecord } from '../data/provider'
import { fmtDate, fmtDateTime, formatCnic, isoToday } from '../lib/format'
import { useHistoryFilters } from './HistoryFilters'

const STEPS = ['Find the patient', 'Clinical details', 'Admission details', 'Documents', 'Sender details']
const TAGS = ['ID front', 'ID back', 'Other documents', 'Health card']
type DocRow = { key: number; file: File | null; tags: string[] }
let docKey = 0
const newDoc = (): DocRow => ({ key: ++docKey, file: null, tags: [] })

const blank = () => ({
  by: 'nid' as 'nid' | 'card', query: '', cardNo: '', patient: '', contact: '',
  symptoms: '', diagnosis: '', treatment: '', physician: '', admission: '', cost: '', stay: '', hospitalContact: '',
})

function RequestForm({ prefill, onViewAll }: { prefill?: string; onViewAll: () => void }) {
  const [step, setStep] = useState(0)
  const [f, setF] = useState(() => ({ ...blank(), query: prefill || '' }))
  const [record, setRecord] = useState<PatientRecord | null>(() => (prefill ? findPatient('nid', prefill) || null : null))
  const [searched, setSearched] = useState(false)
  const [docs, setDocs] = useState<DocRow[]>(() => [newDoc()])
  const [error, setError] = useState('')
  const [done, setDone] = useState<{ id: string; claimNo: string } | null>(null)
  const set = (k: keyof ReturnType<typeof blank>) => (v: string) => { setF(x => ({ ...x, [k]: v })); setError('') }
  const card = record?.cards.find(c => c.cardNo === f.cardNo)

  const search = () => {
    const found = findPatient(f.by, f.query) || null
    setRecord(found); setSearched(true); setError('')
    // A search by card number picks that card straight away.
    setF(x => ({ ...x, cardNo: found && x.by === 'card' ? x.query.trim().toUpperCase() : '', patient: '' }))
  }

  /** Returns why the current step is incomplete, or an empty string. */
  const problem = () => {
    if (step === 0) {
      if (!record) return 'Search for the patient first.'
      if (!f.cardNo || !f.patient || !f.contact.trim()) return 'Select the health card and patient, and enter a contact number.'
    }
    if (step === 1 && !(f.symptoms.trim() && f.diagnosis.trim() && f.treatment.trim())) return 'Fill in all three clinical details.'
    if (step === 2) {
      if (!(f.physician.trim() && f.admission && f.cost && f.stay)) return 'Fill in all four admission details.'
      if (!(Number(f.cost) > 0)) return 'Expected cost must be more than zero.'
      if (!(Number.isInteger(Number(f.stay)) && Number(f.stay) >= 1 && Number(f.stay) <= 365)) return 'Length of stay must be a whole number of days, from 1 to 365.'
    }
    if (step === 3) {
      const tags = docs.filter(d => d.file).flatMap(d => d.tags)
      const missing = ['ID back', 'Health card'].filter(t => !tags.includes(t))
      if (missing.length) return `Attach a file for each required document. Missing: ${missing.join(' and ')}.`
    }
    if (step === 4 && !f.hospitalContact.trim()) return 'Enter the hospital’s contact number.'
    return ''
  }

  const next = (e: React.FormEvent) => {
    e.preventDefault()
    const why = problem()
    if (why) { setError(why); return }
    setError('')
    if (step < 4) { setStep(step + 1); return }
    setDone(submitApproval({ record: record!, cardNo: f.cardNo, patient: f.patient, contact: f.contact.trim(), diagnosis: f.diagnosis.trim(), cost: Number(f.cost), admission: f.admission, stay: Number(f.stay) }))
  }

  const restart = () => { setDone(null); setStep(0); setF(blank()); setRecord(null); setSearched(false); setDocs([newDoc()]) }

  if (done) return (<Card><Success title="Request sent to the insurer"
    actions={<><button className="btn" onClick={restart}>New request</button><button className="btn primary" onClick={onViewAll}>View all approvals</button></>}>
    Approval request <strong>{done.id}</strong> was created for claim <strong>{done.claimNo}</strong>.</Success></Card>)

  const update = (key: number, patch: Partial<DocRow>) => { setDocs(list => list.map(d => (d.key === key ? { ...d, ...patch } : d))); setError('') }

  return (<Card>
    <Steps steps={STEPS} current={step}/>
    <form className="form" onSubmit={next} noValidate style={{ marginTop: 24, maxWidth: 760, marginInline: 'auto' }}>
      <h3 style={{ fontSize: 17 }}>Step {step + 1} of 5: {STEPS[step]}</h3>
      <div className="tab-panel" key={step}>
        {step === 0 && <>
          <div className="chips" role="radiogroup" aria-label="Search by">
            {([['nid', 'National ID'], ['card', 'Health card number']] as const).map(([id, label]) => <button type="button" role="radio" aria-checked={f.by === id} key={id} className={'chip' + (f.by === id ? ' on' : '')}
              onClick={() => { setF(x => ({ ...x, by: id, query: '', cardNo: '', patient: '' })); setRecord(null); setSearched(false); setError('') }}>{label}</button>)}
          </div>
          <div className="between" style={{ alignItems: 'flex-end' }}>
            <div style={{ flex: '1 1 240px' }}><Field label={f.by === 'nid' ? 'National ID' : 'Health card number'} required>
              <input inputMode={f.by === 'nid' ? 'numeric' : 'text'} placeholder={f.by === 'nid' ? '00000-0000000-0' : 'CC-2026-000000'} value={f.query}
                onChange={e => { set('query')(f.by === 'nid' ? formatCnic(e.target.value) : e.target.value); setRecord(null); setSearched(false) }}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); search() } }}/></Field></div>
            <button type="button" className="btn primary" disabled={!f.query.trim()} onClick={search}><Search size={15}/>Search</button>
          </div>
          <p className="muted small">Demo patients: national ID {patients[0].nationalId} or health card {patients[1].cards[0].cardNo}.</p>
          {searched && !record && <Alert tone="bad">No patient found. Check the number and search again.</Alert>}
          {record && <>
            <Alert tone="ok">Found {record.employee} ({record.employeeId}).</Alert>
            <div className="form-grid">
              <Field label="Select Health Card" required><Select value={f.cardNo} onChange={v => { setF(x => ({ ...x, cardNo: v, patient: '' })); setError('') }} options={[{ value: '', label: 'Choose a card' }, ...record.cards.map(c => ({ value: c.cardNo, label: `${c.cardNo} · ${c.policy}` }))]}/></Field>
              <Field label="Select Patient" required><Select value={f.patient} onChange={set('patient')} options={[{ value: '', label: card ? 'Choose the patient' : 'Choose a card first' }, ...(card?.people.map(p => ({ value: p.name, label: `${p.name} (${p.relation})` })) || [])]}/></Field>
              <Field label="Contact Number" required><input type="tel" placeholder="+92 300 0000000" value={f.contact} onChange={e => set('contact')(e.target.value)}/></Field>
            </div>
          </>}
        </>}
        {step === 1 && <>
          <Field label="Presenting complaints or symptoms" required><textarea value={f.symptoms} onChange={e => set('symptoms')(e.target.value)}/></Field>
          <Field label="Initial diagnosis" required><textarea value={f.diagnosis} onChange={e => set('diagnosis')(e.target.value)}/></Field>
          <Field label="Treatment description" required><textarea value={f.treatment} onChange={e => set('treatment')(e.target.value)}/></Field>
        </>}
        {step === 2 && <div className="form-grid">
          <Field label="Treating physician" required><input value={f.physician} onChange={e => set('physician')(e.target.value)} placeholder="Doctor’s name"/></Field>
          <Field label="Admission date" required><input type="date" value={f.admission} onChange={e => set('admission')(e.target.value)}/></Field>
          <Field label="Expected cost (PKR)" required><input type="number" min="1" inputMode="numeric" value={f.cost} onChange={e => set('cost')(e.target.value)}/></Field>
          <Field label="Expected length of stay (days)" required><input type="number" min="1" max="365" inputMode="numeric" value={f.stay} onChange={e => set('stay')(e.target.value)}/></Field>
        </div>}
        {step === 3 && <>
          <p className="muted small">Attach files, then tick what each one is. An <strong>ID back</strong> and a <strong>health card</strong> are required.</p>
          {docs.map((d, i) => <div className="doc-block" key={d.key}>
            <div className="between" style={{ flexWrap: 'nowrap' }}>
              <label className="file-pick">
                <span className="btn sm"><UploadIcon size={14}/>Choose File</span>
                <input className="sr-only" type="file" accept="image/*,.pdf" aria-label={`Choose file ${i + 1}`} onChange={e => { const file = e.target.files?.[0] || null; update(d.key, { file, tags: file ? d.tags : [] }) }}/>
                <span className="name">{d.file ? d.file.name : 'No file chosen'}</span>
              </label>
              <button type="button" className="icon-btn sm" aria-label={`Remove file row ${i + 1}`} disabled={docs.length === 1} onClick={() => setDocs(docs.filter(x => x.key !== d.key))}><Trash2 size={14}/></button>
            </div>
            {d.file && <div className="tick-row">{TAGS.map(t => <label className="check" key={t}>
              <input type="checkbox" checked={d.tags.includes(t)} onChange={e => update(d.key, { tags: e.target.checked ? [...d.tags, t] : d.tags.filter(x => x !== t) })}/>{t}</label>)}</div>}
          </div>)}
          <button type="button" className="btn sm" style={{ alignSelf: 'flex-start' }} onClick={() => setDocs([...docs, newDoc()])}><Plus size={14}/>Add another file</button>
        </>}
        {step === 4 && <>
          <div className="form-grid">
            <Field label="Hospital name"><input readOnly value={provider.name}/></Field>
            <Field label="Sender name"><input readOnly value={providerUser.name}/></Field>
            <Field label="Date"><input readOnly value={fmtDate(isoToday())}/></Field>
            <Field label="Hospital contact number" required><input type="tel" placeholder={provider.phone} value={f.hospitalContact} onChange={e => set('hospitalContact')(e.target.value)}/></Field>
          </div>
          <Alert>Requesting approval for <strong>{f.patient}</strong> on card {f.cardNo}. Diagnosis: {f.diagnosis}. Admission {fmtDate(f.admission)}, {f.stay} day(s), expected cost PKR {Number(f.cost).toLocaleString('en-US')}.</Alert>
        </>}
      </div>
      {error && <Alert tone="bad">{error}</Alert>}
      <div className="between">
        <button type="button" className="btn" disabled={step === 0} onClick={() => { setStep(step - 1); setError('') }}><ArrowLeft size={15}/>Back</button>
        <button type="submit" className="btn primary">{step === 4 ? <><Send size={15}/>Submit</> : <>Next<ArrowRight size={15}/></>}</button>
      </div>
    </form>
  </Card>)
}

function AllApprovals() {
  const { rows, panel } = useHistoryFilters(approvals, a => a.createdAt)
  return (<Card flush>
    {panel}
    <DataTable rows={rows} rowKey={a => a.id} pageSize={10} emptyTitle="No approval requests found" columns={[
      { key: 'row', label: '#', render: (_, i) => i + 1 },
      { key: 'employee', label: 'Employee name', sort: a => a.employee, render: a => <span className="strong">{a.employee}</span> },
      { key: 'patient', label: 'Patient name', sort: a => a.patient, render: a => a.patient },
      { key: 'card', label: 'Health card number', render: a => a.cardNo },
      { key: 'created', label: 'Created at', sort: a => a.createdAt, render: a => fmtDateTime(a.createdAt) },
      { key: 'contact', label: 'Contact number', render: a => a.contact },
    ]}/>
  </Card>)
}

export default function Approval() {
  const state = (useLocation().state || {}) as { nationalId?: string }
  const [tab, setTab] = useState<'request' | 'all'>('request')
  return (<>
    <PageHead title="Approval" sub="Ask the insurer to approve treatment before admission, and look up earlier requests."/>
    <Tabs label="Approval" value={tab} onChange={setTab} items={[{ id: 'request', label: 'Approval Request' }, { id: 'all', label: 'All Approvals', count: approvals.length }]}/>
    {/* The form stays mounted so a half-finished request survives switching tabs. */}
    <div hidden={tab !== 'request'}><RequestForm prefill={state.nationalId} onViewAll={() => setTab('all')}/></div>
    {tab === 'all' && <div className="tab-panel"><AllApprovals/></div>}
  </>)
}
