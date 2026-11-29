/* Extra HR tools kept from the earlier version: employees, insights, requests and invoices. */
import { useState } from 'react'
import { Download, UserPlus, UsersRound, Search, UserMinus } from 'lucide-react'
import { Card, Field, Modal, PageHead, Status, toast } from '../ui/kit'
import DataTable from '../ui/DataTable'
import { ChartCard, bars, donut, trend } from '../ui/Charts'
import { employees, hrClaims, hrRequests, insuredPersons, isParent, PREMIUM, MONTHS, type Employee } from '../data/hr'
import { policies } from '../data/member'
import { COMPANY } from '../data/common'
import { has, isoToday, fmtDate, pkr, sum } from '../lib/format'
import { downloadCsv } from '../lib/files'
import { commit } from '../lib/store'
import { groupBy, byMonth, top } from './analysis'

const monthlyPremium = () => Math.round(sum(policies, p => PREMIUM[p.id]) / 12)

function addRequest(type: string, who: string) {
  hrRequests.unshift({ id: 'REQ-' + (310 + hrRequests.length), type, who, date: isoToday(), status: 'Pending insurer' })
}
function addEmployee(name: string, dept: string, dependents: number) {
  const n = 1001 + employees.length
  employees.push({
    id: 'E-' + n, memberCode: 'MC-' + n, name, dept, age: 30, gender: 'M', status: 'Active',
    dependents: Array.from({ length: dependents }, (_, i) => ({ name: `Dependent ${i + 1} of ${name}`, relation: i === 0 ? 'Spouse' as const : 'Son' as const, age: i === 0 ? 30 : 5, gender: i === 0 ? 'F' as const : 'M' as const })),
  })
  addRequest('Add employee', name)
}

export function Employees() {
  const [query, setQuery] = useState('')
  const [dept, setDept] = useState('All')
  const [modal, setModal] = useState<'' | 'one' | 'many'>('')
  const [leaving, setLeaving] = useState<Employee | null>(null)
  const [form, setForm] = useState({ name: '', dept: '', dependents: '0' })
  const [text, setText] = useState('')
  const depts = ['All', ...Array.from(new Set(employees.map(e => e.dept)))]
  const rows = employees.filter(e => has(e.name, query) && (dept === 'All' || e.dept === dept))
  const lines = text.split('\n').map(l => l.split(',').map(x => x.trim())).filter(p => p[0] && p[1])
  const count = (v: string | undefined) => Math.max(0, Math.min(8, Math.floor(Number(v) || 0)))

  const addOne = (e: React.FormEvent) => {
    e.preventDefault()
    addEmployee(form.name.trim(), form.dept.trim(), count(form.dependents))
    setForm({ name: '', dept: '', dependents: '0' }); setModal(''); commit(); toast('Employee added. The insurer will confirm.')
  }
  const addMany = () => {
    lines.forEach(p => addEmployee(p[0], p[1], count(p[2])))
    setText(''); setModal(''); commit(); toast(`${lines.length} employees added`)
  }
  const remove = () => {
    leaving!.status = 'Removed'
    addRequest('Remove employee', leaving!.name)
    setLeaving(null); commit(); toast('Removal request sent to the insurer', 'info')
  }
  const exportList = () => { downloadCsv('employees.csv', ['ID', 'Name', 'Department', 'Dependents', 'Status'], employees.map(e => [e.id, e.name, e.dept, e.dependents.length, e.status])); toast('Employee list downloaded') }

  return (<>
    <PageHead title="Employees" sub="Add joiners and remove leavers. Each change goes to the insurer as a request.">
      <button className="btn" onClick={exportList}><Download size={15}/>Export CSV</button>
      <button className="btn" onClick={() => setModal('many')}><UsersRound size={15}/>Add several</button>
      <button className="btn primary" onClick={() => setModal('one')}><UserPlus size={15}/>Add employee</button>
    </PageHead>
    <div className="input-icon" style={{ maxWidth: 380 }}><Search size={16}/><input className="input" aria-label="Search employees by name" placeholder="Search by name" value={query} onChange={e => setQuery(e.target.value)}/></div>
    <div className="chips">{depts.map(d => <button key={d} className={'chip' + (dept === d ? ' on' : '')} aria-pressed={dept === d} onClick={() => setDept(d)}>{d}</button>)}</div>
    <Card flush>
      <DataTable rows={rows} rowKey={e => e.id} pageSize={10} columns={[
        { key: 'name', label: 'Employee', sort: e => e.name, render: e => <><span className="strong">{e.name}</span><span className="sub">{e.id}</span></> },
        { key: 'dept', label: 'Department', sort: e => e.dept, render: e => e.dept },
        { key: 'dep', label: 'Dependents', right: true, sort: e => e.dependents.length, render: e => e.dependents.length },
        { key: 'status', label: 'Status', render: e => <Status value={e.status}/> },
        { key: 'action', label: 'Action', right: true, render: e => e.status === 'Active' ? <button className="btn sm danger" onClick={() => setLeaving(e)}><UserMinus size={14}/>Remove</button> : <span className="muted small">Requested</span> },
      ]}/>
    </Card>

    {modal === 'one' && <Modal title="Add employee" size="sm" onClose={() => setModal('')}>
      <form className="form" onSubmit={addOne}>
        <Field label="Full name" required><input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}/></Field>
        <div className="form-grid">
          <Field label="Department" required><input value={form.dept} onChange={e => setForm({ ...form, dept: e.target.value })}/></Field>
          <Field label="Dependents"><input type="number" min="0" max="8" value={form.dependents} onChange={e => setForm({ ...form, dependents: e.target.value })}/></Field>
        </div>
        <button className="btn primary" disabled={!form.name.trim() || !form.dept.trim()}>Add to policy</button>
      </form>
    </Modal>}
    {modal === 'many' && <Modal title="Add several employees" size="sm" onClose={() => setModal('')}>
      <div className="form">
        <Field label="One person per line: name, department, dependents"><textarea rows={6} value={text} onChange={e => setText(e.target.value)} placeholder={'Sara Malik, Finance, 2\nBilal Ahmed, Sales, 0'}/></Field>
        <button className="btn primary" disabled={!lines.length} onClick={addMany}>Add {lines.length || ''} {lines.length === 1 ? 'person' : 'people'}</button>
      </div>
    </Modal>}
    {leaving && <Modal title={`Remove ${leaving.name}?`} size="sm" onClose={() => setLeaving(null)}
      footer={<><button className="btn" onClick={() => setLeaving(null)}>Cancel</button><button className="btn primary" onClick={remove}>Send removal request</button></>}>
      <p>Cover for this employee and their {leaving.dependents.length} dependents ends once the insurer confirms.</p>
    </Modal>}
  </>)
}

export function Insights() {
  const months = byMonth(hrClaims)
  const premium = months.map(m => ({ m: m.m, Premium: monthlyPremium(), Claims: m['Paid amount'] }))
  const active = employees.filter(e => e.status === 'Active')
  const dept = (id: string) => employees.find(e => e.id === id)?.dept || 'Other'
  const slices = (key: (c: (typeof hrClaims)[number]) => string) => groupBy(hrClaims, key).map(g => ({ n: g.name, v: g.payable })).sort((a, b) => b.v - a.v)
  const dependents = insuredPersons().filter(p => p.relation !== 'Self')
  const relationMix = [{ n: 'Spouse', v: 0 }, { n: 'Children', v: 0 }, { n: 'Parents', v: 0 }]
  new Map(dependents.map(p => [p.employeeId + p.name, p.relation])).forEach(r => { relationMix[r === 'Spouse' ? 0 : isParent(r) ? 2 : 1].v++ })

  return (<>
    <PageHead title="Insights" sub="How your team uses the benefit. Totals only: no diagnoses or medical notes are shown."/>
    <div className="grid cols-2">
      <ChartCard title="Premium vs claims paid" sub="PKR per month">{trend(premium, { keys: ['Premium', 'Claims'], area: true, fmt: pkr })}</ChartCard>
      <ChartCard title="Claims paid each month" sub="PKR">{bars(months, { x: 'm', keys: ['Paid amount'], fmt: pkr })}</ChartCard>
      <ChartCard title="Payable by service code" sub="PKR">{bars(slices(c => c.service), { horizontal: true, fmt: pkr, labelWidth: 150 })}</ChartCard>
      <ChartCard title="Cashless vs reimbursement" sub="Payable amount">{donut(slices(c => c.type), pkr)}</ChartCard>
      <ChartCard title="Claims by department" sub="Payable amount, PKR">{bars(slices(c => dept(c.empId)), { horizontal: true, fmt: pkr, color: 'var(--c3)' })}</ChartCard>
      <ChartCard title="Hospitals used most" sub="Payable amount, PKR">{bars(top(slices(c => c.provider), s => s.v), { horizontal: true, fmt: pkr, color: 'var(--c5)', labelWidth: 170 })}</ChartCard>
      <ChartCard title="Employees by department" sub="Updates as you add or remove people">{bars(Object.entries(active.reduce<Record<string, number>>((o, e) => ({ ...o, [e.dept]: (o[e.dept] || 0) + 1 }), {})).map(([n, v]) => ({ n, v })))}</ChartCard>
      <ChartCard title="Dependents covered">{donut(relationMix)}</ChartCard>
    </div>
  </>)
}

export function Requests() {
  return (<>
    <PageHead title="Requests" sub="Changes sent to the insurer and where they stand."/>
    <Card flush>
      <DataTable rows={hrRequests} rowKey={r => r.id} pageSize={10} emptyTitle="No requests yet" emptyText="Employee changes will appear here." columns={[
        { key: 'id', label: 'Request', render: r => <span className="strong">{r.id}</span> },
        { key: 'type', label: 'Type', render: r => r.type },
        { key: 'who', label: 'Employee', render: r => r.who },
        { key: 'date', label: 'Sent', render: r => fmtDate(r.date) },
        { key: 'status', label: 'Status', render: r => <Status value={r.status}/> },
      ]}/>
    </Card>
  </>)
}

export function Invoices() {
  const amount = monthlyPremium()
  const invoices = [...MONTHS].map((m, i) => ({ id: `INV-26${String(i + 1).padStart(2, '0')}`, period: `${m} 2026`, status: i === 10 ? 'Pending' : 'Paid' })).reverse()
  return (<>
    <PageHead title="Invoices" sub={`Monthly premium for your group policies. ${invoices[0].id} is due on 05 Dec 2026.`}/>
    <Card flush>
      <DataTable rows={invoices} rowKey={i => i.id} pageSize={6} columns={[
        { key: 'id', label: 'Invoice', render: i => <span className="strong">{i.id}</span> },
        { key: 'period', label: 'Period', render: i => i.period },
        { key: 'amount', label: 'Amount', right: true, render: () => pkr(amount) },
        { key: 'status', label: 'Status', render: i => <Status value={i.status}/> },
        { key: 'dl', label: 'Action', right: true, render: i => <button className="btn sm" onClick={() => { downloadCsv(i.id + '.csv', ['Invoice', 'Period', 'Employer', 'Amount (PKR)', 'Status'], [[i.id, i.period, COMPANY.name, amount, i.status]]); toast(i.id + ' downloaded') }}><Download size={14}/>CSV</button> },
      ]}/>
    </Card>
  </>)
}
