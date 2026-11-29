import { useState } from 'react'
import { Download, Eye } from 'lucide-react'
import { Card, Field, PageHead, Select, Status, Tabs, toast } from '../ui/kit'
import DataTable, { Filters, useFilters } from '../ui/DataTable'
import { SubmissionView } from '../member/ClaimViews'
import { insuredPersons, hrClaims, employees, type InsuredPerson, type HrClaim } from '../data/hr'
import { policies, policyById, policyLabel, submissions, type Submission } from '../data/member'
import { CLAIM_STATUSES, SERVICE_CODES } from '../data/common'
import { fmtDateTime, has, pkr } from '../lib/format'
import { downloadCsv } from '../lib/files'

type TabId = 'persons' | 'processed' | 'submitted'

function Toolbar({ policy, setPolicy, count, onExport }: { policy: string; setPolicy: (v: string) => void; count: number; onExport: () => void }) {
  return (<div className="toolbar">
    <Field label="Policy"><Select value={policy} onChange={setPolicy} options={[{ value: '', label: 'All policies' }, ...policies.map(p => ({ value: p.id, label: policyLabel(p) }))]}/></Field>
    <button className="btn primary" disabled={!count} onClick={() => { onExport(); toast(`Exported ${count} ${count === 1 ? 'record' : 'records'} to CSV`) }}><Download size={15}/>Download list</button>
  </div>)
}

function Persons() {
  const [policy, setPolicy] = useState('')
  const f = useFilters({ name: '', health: '', member: '', emp: '' })
  const rows = insuredPersons()
    .filter(p => (!policy || p.policyId === policy) && has(p.name, f.applied.name) && has(p.healthCode, f.applied.health) && has(p.memberCode, f.applied.member) && has(p.employeeId, f.applied.emp))
    .sort((a, b) => a.employeeId.localeCompare(b.employeeId) || Number(a.relation !== 'Self') - Number(b.relation !== 'Self') || a.name.localeCompare(b.name))

  const exportList = () => downloadCsv('insured-persons.csv', ['Person name', 'Health code', 'Member code', 'Employee ID', 'Age', 'Gender', 'Relation', 'Policy'],
    rows.map((p: InsuredPerson) => [p.name, p.healthCode, p.memberCode, p.employeeId, p.age, p.gender, p.relation, policyById(p.policyId).no]))

  return (<Card flush>
    <Toolbar policy={policy} setPolicy={setPolicy} count={rows.length} onExport={exportList}/>
    <Filters active={f.active} onClear={f.clear}>
      <Field label="Person name"><input value={f.draft.name} onChange={e => f.set('name')(e.target.value)}/></Field>
      <Field label="Health code"><input value={f.draft.health} onChange={e => f.set('health')(e.target.value)}/></Field>
      <Field label="Member code"><input value={f.draft.member} onChange={e => f.set('member')(e.target.value)}/></Field>
      <Field label="Employee ID"><input value={f.draft.emp} onChange={e => f.set('emp')(e.target.value)}/></Field>
    </Filters>
    <DataTable rows={rows} rowKey={p => p.key} pageSize={12} groupBy={p => `${p.employee} · ${p.employeeId}`} columns={[
      { key: 'name', label: 'Person name', render: p => <><span className="strong">{p.name}</span>{!policy && <span className="sub">{policyById(p.policyId).type}</span>}</> },
      { key: 'health', label: 'Health code', render: p => p.healthCode },
      { key: 'member', label: 'Member code', render: p => p.memberCode },
      { key: 'emp', label: 'Employee ID', render: p => p.employeeId },
      { key: 'age', label: 'Age', right: true, render: p => p.age },
      { key: 'gender', label: 'Gender', render: p => p.gender },
      { key: 'relation', label: 'Relation', render: p => p.relation },
    ]}/>
  </Card>)
}

function Processed() {
  const [policy, setPolicy] = useState('')
  const f = useFilters({ name: '', no: '', service: '', status: '' })
  const rows = hrClaims.filter(c => (!policy || c.policyId === policy) && has(c.patient, f.applied.name) && has(c.no, f.applied.no)
    && (!f.applied.service || c.service === f.applied.service) && (!f.applied.status || c.status === f.applied.status))
  const exportList = () => downloadCsv('processed-claims.csv', ['Claim number', 'Payable amount', 'Patient', 'Relation', 'Service code', 'Status', 'Policy', 'Employee', 'Date'],
    rows.map((c: HrClaim) => [c.no, c.payable, c.patient, c.relation, c.service, c.status, policyById(c.policyId).no, c.employee, c.date]))

  return (<Card flush>
    <Toolbar policy={policy} setPolicy={setPolicy} count={rows.length} onExport={exportList}/>
    <Filters active={f.active} onClear={f.clear}>
      <Field label="Patient name"><input value={f.draft.name} onChange={e => f.set('name')(e.target.value)}/></Field>
      <Field label="Claim number"><input value={f.draft.no} onChange={e => f.set('no')(e.target.value)}/></Field>
      <Field label="Service code"><Select value={f.draft.service} onChange={f.set('service')} options={[{ value: '', label: 'All service codes' }, ...SERVICE_CODES]}/></Field>
      <Field label="Claim status"><Select value={f.draft.status} onChange={f.set('status')} options={[{ value: '', label: 'All statuses' }, ...CLAIM_STATUSES]}/></Field>
    </Filters>
    <DataTable rows={rows} rowKey={c => c.no} pageSize={10} columns={[
      { key: 'no', label: 'Claim number', sort: c => c.no, render: c => <span className="strong">{c.no}</span> },
      { key: 'amount', label: 'Amount', right: true, sort: c => c.payable, render: c => pkr(c.payable) },
      { key: 'patient', label: 'Patient', sort: c => c.patient, render: c => c.patient },
      { key: 'relation', label: 'Relation', render: c => c.relation },
      { key: 'service', label: 'Service code', render: c => c.service },
      { key: 'status', label: 'Status', sort: c => c.status, render: c => <Status value={c.status}/> },
    ]}/>
  </Card>)
}

function Submitted() {
  const [policy, setPolicy] = useState('')
  const f = useFilters({ name: '', ref: '' })
  const [view, setView] = useState<Submission | null>(null)
  const active = new Set(employees.map(e => e.id))
  const rows = submissions.filter(s => active.has(s.employeeId) && (!policy || s.policyId === policy) && has(s.claimant, f.applied.name) && has(s.ref, f.applied.ref))
  const exportList = () => downloadCsv('submitted-claims.csv', ['Claimant name', 'Reference number', 'Submitted', 'Amount', 'Policy'],
    rows.map(s => [s.claimant, s.ref, fmtDateTime(s.date), s.amount, policyById(s.policyId).no]))

  return (<Card flush>
    <Toolbar policy={policy} setPolicy={setPolicy} count={rows.length} onExport={exportList}/>
    <Filters active={f.active} onClear={f.clear}>
      <Field label="Claimant name"><input value={f.draft.name} onChange={e => f.set('name')(e.target.value)}/></Field>
      <Field label="Reference number"><input value={f.draft.ref} onChange={e => f.set('ref')(e.target.value)}/></Field>
    </Filters>
    <DataTable rows={rows} rowKey={s => s.ref} pageSize={10} defaultSort={{ key: 'date', desc: true }} columns={[
      { key: 'name', label: 'Claimant name', sort: s => s.claimant, render: s => <span className="strong">{s.claimant}</span> },
      { key: 'ref', label: 'Reference number', sort: s => s.ref, render: s => s.ref },
      { key: 'date', label: 'Submitted', sort: s => s.date, render: s => fmtDateTime(s.date) },
      { key: 'amount', label: 'Amount', right: true, sort: s => s.amount, render: s => pkr(s.amount) },
      { key: 'view', label: 'Action', right: true, render: s => <button className="btn sm" onClick={() => setView(s)}><Eye size={14}/>View</button> },
    ]}/>
    {view && <SubmissionView s={view} onClose={() => setView(null)}/>}
  </Card>)
}

export default function Reports() {
  const [tab, setTab] = useState<TabId>('persons')
  return (<>
    <PageHead title="Reports" sub="The records behind the dashboard. Filter them, then download the list."/>
    <Tabs label="Reports" value={tab} onChange={setTab} items={[{ id: 'persons', label: 'Insured Persons' }, { id: 'processed', label: 'Processed Claims' }, { id: 'submitted', label: 'Submitted Claims' }]}/>
    <div className="tab-panel" key={tab}>{tab === 'persons' ? <Persons/> : tab === 'processed' ? <Processed/> : <Submitted/>}</div>
  </>)
}
