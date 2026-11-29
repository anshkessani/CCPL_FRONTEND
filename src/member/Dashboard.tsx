import { useNavigate, Link } from 'react-router-dom'
import { ArrowRight, MapPin, FilePlus2, Phone } from 'lucide-react'
import CardCarousel from './InsuranceCard'
import { Card, KV, Ring, Status } from '../ui/kit'
import DataTable from '../ui/DataTable'
import { ChartCard, bars, donut, PALETTE } from '../ui/Charts'
import { member, policies, processed, submissions, usedBy, limitOf, personIn, policyById } from '../data/member'
import { HELPLINE, MONTHS_YTD } from '../data/common'
import { fmtDate, pct, pkr, sum } from '../lib/format'

export default function Dashboard() {
  const nav = useNavigate()
  const mineSubmitted = submissions.filter(s => s.claimant === member.name)
  const spend = policies.map(p => ({ n: p.type, v: usedBy(p.id), p }))
  const spent = sum(spend, s => s.v)
  const limit = sum(policies, limitOf)
  const monthly = [...MONTHS_YTD, 'Dec'].map((m, i) => ({ m, Spending: sum(processed.filter(c => Number(c.date.slice(5, 7)) === i + 1), c => c.paid) }))

  const approved = processed.filter(c => c.status === 'Paid' || c.status === 'Valid Claim')
  const rejected = processed.filter(c => c.status === 'Rejected Claim')
  const recent = [...processed].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5)
  const main = policies[0]
  const dependents = policies.flatMap(p => p.people).filter((x, i, all) => x.relation !== 'Self' && all.findIndex(y => y.id === x.id) === i)

  return (<>
    <div className="actions-grid">
      <Link className="action-card" to="/member/claims" state={{ add: true }}><span className="tile-icon"><FilePlus2 size={20}/></span><span><b>Submit a claim</b><small>Paid yourself? Upload your documents</small></span></Link>
      <Link className="action-card" to="/member/hospitals"><span className="tile-icon"><MapPin size={20}/></span><span><b>Find a cashless hospital</b><small>Show your card, pay nothing at the desk</small></span></Link>
      <a className="action-card" href={'tel:' + HELPLINE.replace(/\s/g, '')}><span className="tile-icon"><Phone size={20}/></span><span><b>24/7 helpline</b><small>{HELPLINE}</small></span></a>
    </div>

    <div className="grid wide-right top">
      <Card title="Insurance cards" sub={`${policies.length} policies arranged by your employer`}><CardCarousel/></Card>
      <Card title="Profile summary" action={<button className="btn sm" onClick={() => nav('/member/profile')}>More Details<ArrowRight size={14}/></button>}>
        <div className="stack">
          <KV items={[['National ID', member.cnic], ['Name', member.name], ['Plan', main.plan], ['Age', member.age], ['Relation', 'Self'], ['Gender', member.gender], ['Policy start', fmtDate(main.effective)], ['Policy end', fmtDate(main.expiry)]]}/>
          <div className="table-wrap" style={{ margin: '0 -20px' }}><table className="table"><thead><tr><th>Family member</th><th>Relation</th><th className="r">Age</th></tr></thead>
            <tbody>{dependents.map(d => <tr key={d.id}><td className="strong">{d.name}</td><td>{d.relation}</td><td className="r">{d.age}</td></tr>)}</tbody></table></div>
        </div>
      </Card>
    </div>

    <div className="grid cols-3">
      <ChartCard title="Spending by policy type" sub={`${pkr(spent)} spent this policy year`} height={190}>{donut(spend.map(({ n, v }) => ({ n: n.replace(' Hospitalisation', ' hosp.'), v })), pkr)}</ChartCard>
      <ChartCard title="Monthly spending" sub="Policy year Jan to Dec 2026" height={190}>{bars(monthly, { x: 'm', keys: ['Spending'], fmt: pkr })}</ChartCard>
      <Card title="Limit usage" sub={`Across ${pkr(limit)} of total cover`}>
        <div className="ring-row">
          <Ring value={pct(spent, limit)} label="Limits used" color="var(--c2)"/>
          <Ring value={100 - pct(spent, limit)} label="Remaining"/>
        </div>
        <div className="list" style={{ marginTop: 14 }}>{spend.map((s, i) => <div className="row-item" key={s.n} style={{ padding: '7px 2px' }}>
          <span style={{ width: 9, height: 9, borderRadius: 3, background: PALETTE[i] }}/><span className="grow small">{s.n}</span>
          <span className="small num"><strong>{pct(s.v, spent)}%</strong> · {pkr(s.v)}</span></div>)}</div>
      </Card>
    </div>

    <Card flush title="Recent claims" action={<button className="btn sm primary" onClick={() => nav('/member/claims', { state: { tab: 'processed' } })}>View Claims<ArrowRight size={14}/></button>}>
      <DataTable rows={recent} rowKey={c => c.no} pageSize={5} columns={[
        { key: 'policy', label: 'Policy number', render: c => policyById(c.policyId).no },
        { key: 'patient', label: 'Patient name', render: c => <span className="strong">{personIn(policyById(c.policyId), c.personId)?.name}</span> },
        { key: 'relation', label: 'Relation', render: c => personIn(policyById(c.policyId), c.personId)?.relation },
        { key: 'no', label: 'Claim number', render: c => c.no },
        { key: 'amount', label: 'Amount', right: true, render: c => pkr(c.claimed) },
        { key: 'status', label: 'Status', render: c => <Status value={c.status}/> },
      ]}/>
    </Card>

    <div className="grid wide-right">
      <Card title="Claims summary" sub="Processed claims this policy year">
        <div className="split-figs">
          <div className="fig ok"><b>{pct(approved.length, processed.length)}%</b><span>Approved claims</span><span>{pkr(sum(approved, c => c.payable))}</span></div>
          <div className="fig bad"><b>{pct(rejected.length, processed.length)}%</b><span>Rejected claims</span><span>{pkr(sum(rejected, c => c.claimed))}</span></div>
        </div>
        <div className="trio" style={{ marginTop: 12 }}>
          <div><small>Total claims</small><b>{processed.length + mineSubmitted.length}</b></div>
          <div><small>Submitted</small><b>{mineSubmitted.length}</b></div>
          <div><small>Processed</small><b>{processed.length}</b></div>
        </div>
      </Card>
      <Card title="Available limits" sub="Share of each policy limit still available">
        <div className="ring-row">{policies.map((p, i) => {
          const left = limitOf(p) - usedBy(p.id)
          return <Ring key={p.id} value={pct(left, limitOf(p))} label={p.type} sub={pkr(left) + ' left'} color={PALETTE[i]}/>
        })}</div>
      </Card>
    </div>
  </>)
}
