import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Eye, Send } from 'lucide-react'
import { Alert, Card, Field, KV, Modal, PageHead, Select, Status, Tabs, toast } from '../ui/kit'
import DataTable, { Filters, useFilters } from '../ui/DataTable'
import Upload from '../ui/Upload'
import { DIAGNOSES, PROVIDER_SERVICES, provider, providerClaims, replyToRequirement, type ProviderClaim } from '../data/provider'
import type { ClaimStatus } from '../data/common'
import { fmtDate, formatCnic, has, pkr } from '../lib/format'

const TABS: { id: string; label: string; status?: ClaimStatus }[] = [
  { id: 'all', label: 'All Claims' },
  { id: 'paid', label: 'Paid Claims', status: 'Paid' },
  { id: 'outstanding', label: 'Outstanding Claims', status: 'Valid Claim' },
  { id: 'rejected', label: 'Rejected Claims', status: 'Rejected Claim' },
  { id: 'requirement', label: 'Requirement Claims', status: 'Requirement' },
  { id: 'preauth', label: 'Pre-Auth Claims', status: 'Pre-Authorization' },
]

function ClaimDetails({ c, onClose }: { c: ProviderClaim; onClose: () => void }) {
  const [reply, setReply] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const send = () => { replyToRequirement(c, reply.trim() || `${files.length} document(s) attached`); toast('Reply sent to the claims department'); setReply(''); setFiles([]) }
  return (<Modal title={'Claim ' + c.no} sub={<Status value={c.status}/>} size="lg" onClose={onClose}>
    <div className="stack">
      <KV items={[
        ['Patient name', `${c.patient} (${c.relation})`], ['Insured name', c.insured], ['Insured ID', c.insuredId],
        ['Treatment period', `${fmtDate(c.from)} to ${fmtDate(c.to)}`], ['Provider', provider.name], ['Policy number', c.policyNo],
        ['Service code', c.service], ['Diagnosis', c.diagnosis], ['Claim amount', pkr(c.amount)], ['Paid amount', pkr(c.paid)], ['Claim paid date', fmtDate(c.paidDate)],
      ]}/>
      {c.query && <>
        <Alert tone="warn"><strong>More information needed:</strong> {c.query}</Alert>
        <div className="form">
          <Field label="Your reply"><textarea value={reply} onChange={e => setReply(e.target.value)}/></Field>
          <Upload files={files} setFiles={setFiles} label="Attach the missing documents"/>
          <button className="btn primary" disabled={!reply.trim() && !files.length} onClick={send}><Send size={15}/>Send reply</button>
        </div>
      </>}
      {c.reply && <Alert tone="ok"><strong>Your reply:</strong> {c.reply}</Alert>}
    </div>
  </Modal>)
}

export default function Reports() {
  const start = (useLocation().state as { tab?: string } | null)?.tab
  const [tab, setTab] = useState(start || 'all')
  const f = useFilters({ patient: '', no: '', nid: '', service: '', diagnosis: '' }, true)
  const [view, setView] = useState<ProviderClaim | null>(null)
  const a = f.applied
  const filtered = providerClaims.filter(c => has(c.patient, a.patient) && has(c.no, a.no) && has(c.nationalId, a.nid) && (!a.service || c.service === a.service) && (!a.diagnosis || c.diagnosis === a.diagnosis))
  const status = TABS.find(t => t.id === tab)?.status
  const rows = status ? filtered.filter(c => c.status === status) : filtered

  return (<>
    <PageHead title="Reports" sub={`Claims for ${provider.name}, split by status.`}/>
    <Tabs label="Claim status" value={tab} onChange={setTab} items={TABS.map(t => ({ id: t.id, label: t.label, count: t.status ? filtered.filter(c => c.status === t.status).length : filtered.length }))}/>
    <Card flush>
      <Filters active={f.active} onClear={f.clear} onApply={f.apply}>
        <Field label="Patient name"><input value={f.draft.patient} onChange={e => f.set('patient')(e.target.value)}/></Field>
        <Field label="Claim number"><input value={f.draft.no} onChange={e => f.set('no')(e.target.value)}/></Field>
        <Field label="National ID"><input inputMode="numeric" placeholder="00000-0000000-0" value={f.draft.nid} onChange={e => f.set('nid')(formatCnic(e.target.value))}/></Field>
        <Field label="Service code"><Select value={f.draft.service} onChange={f.set('service')} options={[{ value: '', label: 'All service codes' }, ...PROVIDER_SERVICES]}/></Field>
        <Field label="Diagnosis"><Select value={f.draft.diagnosis} onChange={f.set('diagnosis')} options={[{ value: '', label: 'All diagnoses' }, ...DIAGNOSES]}/></Field>
      </Filters>
      <DataTable dense key={tab} rows={rows} rowKey={c => c.no} pageSize={10} columns={[
        { key: 'row', label: '#', render: (_, i) => i + 1 },
        { key: 'no', label: 'Claim number', sort: c => c.no, render: c => <span className="strong">{c.no}</span> },
        { key: 'view', label: 'Details', render: c => <button className="btn sm" onClick={() => setView(c)}><Eye size={14}/>View</button> },
        { key: 'status', label: 'Claim status', render: c => <Status value={c.status}/> },
        { key: 'insured', label: 'Insured name and ID', sort: c => c.insured, render: c => <>{c.insured}<span className="sub">{c.insuredId}</span></> },
        { key: 'patient', label: 'Patient name', sort: c => c.patient, render: c => <>{c.patient}<span className="sub">{c.relation}</span></> },
        { key: 'dx', label: 'Diagnosis', render: c => c.diagnosis },
        { key: 'service', label: 'Service code', render: c => c.service },
        { key: 'period', label: 'Treatment period', render: c => <>{fmtDate(c.from)}<span className="sub">to {fmtDate(c.to)}</span></> },
        { key: 'received', label: 'Received date', sort: c => c.received, render: c => fmtDate(c.received) },
      ]}/>
    </Card>
    {view && <ClaimDetails c={view} onClose={() => setView(null)}/>}
  </>)
}
