import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ShieldCheck, Users, Wallet, Files, BadgeCheck, Banknote, Receipt, Building2, ClipboardCheck, FileQuestion, XCircle, Hourglass, Coins, ArrowRight, Download } from 'lucide-react'
import { Card, Stat, Tabs, type StatTone } from '../ui/kit'
import DataTable, { type Column } from '../ui/DataTable'
import Calendar from '../ui/Calendar'
import { ChartCard, bars, combo, trend } from '../ui/Charts'
import { hrClaims, insuredPersons, PREMIUM, hrUser } from '../data/hr'
import { policies } from '../data/member'
import { COMPANY } from '../data/common'
import { firstName, num, pkr, pkrShort, sum } from '../lib/format'
import { totals, groupBy, measure, byMonth, top, ageBand, RELATIONS, AGE_BANDS } from './analysis'

type Totals = ReturnType<typeof totals>
type AnalysisRow = Totals & { id: string; label: string; premium: number }

const COLS: [string, (r: AnalysisRow) => number, boolean?][] = [
  ['Premium amount', r => r.premium, true], ['Claims', r => r.claims], ['Paid', r => r.paidCount], ['Outstanding', r => r.outstandingCount],
  ['Reimb.', r => r.reimbursement], ['Cashless', r => r.cashless], ['Rejected', r => r.rejected], ['Requirement', r => r.requirement],
  ['Total payable', r => r.payable, true], ['Total paid', r => r.paidAmount, true], ['Total saving', r => r.saving, true],
]

function AnalysisTable({ title, sub, first, rows, total, pageSize }: { title: string; sub: string; first: string; rows: AnalysisRow[]; total: AnalysisRow; pageSize: number }) {
  const show = (v: number, money?: boolean) => num(money ? Math.round(v) : v)
  const columns: Column<AnalysisRow>[] = [
    { key: 'label', label: first, sort: r => r.label, render: r => <span className="strong">{r.label}</span> },
    ...COLS.map(([label, pick, money]) => ({ key: label, label, right: true, sort: pick, render: (r: AnalysisRow) => show(pick(r), money) })),
  ]
  return (<Card flush title={title} sub={sub}>
    <DataTable dense columns={columns} rows={rows} rowKey={r => r.id} pageSize={pageSize}
      footer={['Total', ...COLS.map(([, pick, money]) => show(pick(total), money))]}/>
  </Card>)
}

export default function HrDashboard() {
  const nav = useNavigate()
  const [metric, setMetric] = useState<'Payable' | 'Claims'>('Payable')
  const t = totals(hrClaims)
  const persons = insuredPersons()
  const lives = new Set(persons.map(p => p.employeeId + p.name)).size
  const premium = sum(policies, p => PREMIUM[p.id])

  const policyRows: AnalysisRow[] = policies.map(p => ({ id: p.id, label: `${p.type} (${p.no.slice(-8)})`, premium: PREMIUM[p.id], ...totals(hrClaims.filter(c => c.policyId === p.id)) }))
  /* An employee's premium is their share, in proportion to the people they have on each policy. */
  const premiumFor = (empId: string) => sum(policies, p => {
    const covered = persons.filter(x => x.policyId === p.id)
    return covered.length ? (PREMIUM[p.id] * covered.filter(x => x.employeeId === empId).length) / covered.length : 0
  })
  const employeeRows: AnalysisRow[] = groupBy(hrClaims, c => c.empId).map(g => ({ id: g.name, label: g.rows[0].employee, premium: premiumFor(g.name), ...totals(g.rows) }))
    .sort((a, b) => a.label.localeCompare(b.label))
  const employeeTotal: AnalysisRow = { id: 'total', label: 'Total', premium: sum(employeeRows, r => r.premium), ...t }

  const tiles: [string, string, typeof Users, StatTone, string?][] = [
    ['Policies', num(policies.length), ShieldCheck, 'violet', 'Active policies'],
    ['Total Lives', num(lives), Users, 'indigo', 'Employees and dependents'],
    ['Total Premium', pkrShort(premium), Wallet, 'sky', pkr(premium)],
    ['Total Claims', num(t.claims), Files, 'violet', 'All claims on record'],
    ['Paid Claims', num(t.paidCount), BadgeCheck, 'green'],
    ['Paid Amount', pkrShort(t.paidAmount), Banknote, 'green', pkr(t.paidAmount)],
    ['Reimbursement Claims', num(t.reimbursement), Receipt, 'sky', 'Paid by member first'],
    ['Cashless Claims', num(t.cashless), Building2, 'indigo', 'Settled with the hospital'],
    ['Pre-Auth Claims', num(t.preAuth), ClipboardCheck, 'violet', 'Approval before treatment'],
    ['Requirement Claims', num(t.requirement), FileQuestion, 'amber', 'Waiting on documents'],
    ['Rejected Claims', num(t.rejected), XCircle, 'rose', 'Declined'],
    ['Outstanding Claims', num(t.outstandingCount), Hourglass, 'amber', 'Still open'],
    ['Outstanding Amount', pkrShort(t.outstandingAmount), Coins, 'amber', pkr(t.outstandingAmount)],
  ]

  const months = byMonth(hrClaims)
  const relation = measure(hrClaims, RELATIONS, c => c.relation)
  const ages = measure(hrClaims, AGE_BANDS, c => ageBand(c.age))
  const topEmployees = top(groupBy(hrClaims, c => c.employee), g => g.count).map(g => ({ n: g.name, Claims: g.count }))
  const topProviders = top(groupBy(hrClaims, c => (c.panel ? c.provider : 'Non-panel hospitals')), g => g.payable)
    .map(g => ({ n: g.name.replace(' University Hospital', '').replace(' Hospital', ''), Payable: g.payable }))
  const topReimbursed = top(groupBy(hrClaims.filter(c => c.type === 'Reimbursement'), c => c.patient), g => g.payable).map(g => ({ n: g.name, Payable: g.payable }))
  const money = metric === 'Payable'
  const switcher = <Tabs label="Measure" value={metric} onChange={setMetric} items={[{ id: 'Payable', label: 'Payable amount' }, { id: 'Claims', label: 'Claim count' }]}/>

  return (<>
    <div className="grid wide-left">
      <section className="hero">
        <div>
          <span className="eyebrow">{COMPANY.name}</span>
          <h1>Welcome, {firstName(hrUser.name)}</h1>
          <p>This portal shows how your group health insurance is performing: the people covered, the premium paid, and what claims are costing. View, filter and export records, or download the forms your team needs.</p>
          <div className="cluster">
            <button className="btn" onClick={() => nav('/client/reports')}>Open reports<ArrowRight size={15}/></button>
            <button className="btn glass" onClick={() => nav('/client/downloads')}><Download size={15}/>Forms and lists</button>
          </div>
        </div>
      </section>
      <Card title="Calendar"><Calendar/></Card>
    </div>

    <div className="stats">{tiles.map(([label, value, icon, tone, hint], i) => <Stat key={label} index={i} label={label} value={value} icon={icon} tone={tone} hint={hint}/>)}</div>

    <AnalysisTable title="Policy-wise claim analysis" sub="Amounts in PKR. Scroll sideways to see every column." first="Policy" rows={policyRows} pageSize={10}
      total={{ id: 'total', label: 'Total', premium, ...t }}/>
    <AnalysisTable title="Employee-wise claim analysis" sub="Insured employees with claims. Premium is each employee’s share, in PKR." first="Employee" rows={employeeRows} pageSize={8} total={employeeTotal}/>

    <div className="between"><h2 style={{ fontSize: 18 }}>Claim trends and drivers</h2>{switcher}</div>
    <div className="grid cols-2">
      <ChartCard title="Claims by relation" sub={money ? 'Payable amount, PKR' : 'Number of claims'}>{bars(relation, { keys: [metric], fmt: money ? pkr : undefined })}</ChartCard>
      <ChartCard title="Claims by age group" sub={money ? 'Payable amount, PKR' : 'Number of claims'}>{bars(ages, { keys: [metric], fmt: money ? pkr : undefined, color: 'var(--c3)' })}</ChartCard>
    </div>
    <div className="grid cols-3">
      <ChartCard title="Top 5 employees by claims" sub="Number of claims">{bars(topEmployees, { keys: ['Claims'], horizontal: true, labelWidth: 108 })}</ChartCard>
      <ChartCard title="Top 5 providers by cost" sub="Payable amount, non-panel grouped">{bars(topProviders, { keys: ['Payable'], horizontal: true, fmt: pkr, color: 'var(--c3)', labelWidth: 134 })}</ChartCard>
      <ChartCard title="Top 5 by reimbursement" sub="Insured persons, payable amount">{bars(topReimbursed, { keys: ['Payable'], horizontal: true, fmt: pkr, color: 'var(--c5)', labelWidth: 108 })}</ChartCard>
    </div>
    <div className="grid cols-3">
      <ChartCard title="Intimation vs payment trend" sub="Claims reported and paid each month">{trend(months, { keys: ['Reported', 'Paid'] })}</ChartCard>
      <ChartCard title="Claims intimation by month" sub="Number of claims reported">{bars(months, { x: 'm', keys: ['Reported'] })}</ChartCard>
      <ChartCard title="Claims and payable over time" sub="Payable (bars) and claim count (line)">{combo(months, { bar: 'Payable', line: 'Claims', barFmt: pkr })}</ChartCard>
    </div>
  </>)
}
