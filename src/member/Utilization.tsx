import { useState } from 'react'
import { Eye } from 'lucide-react'
import { Card, Field, KV, Meter, Modal, PageHead, Select } from '../ui/kit'
import { member, policies, policyById, policyLabel, usedBy, limitOf, type Person } from '../data/member'
import { initials, pct, pkr } from '../lib/format'

function Trio({ limit, used, balance, big }: { limit: number; used: number; balance: number; big?: boolean }) {
  return <div className={'trio' + (big ? ' big' : '')}><div><small>Limit</small><b>{pkr(limit)}</b></div><div><small>Utilization</small><b>{pkr(used)}</b></div><div><small>Balance</small><b>{pkr(balance)}</b></div></div>
}

export default function Utilization() {
  const [id, setId] = useState(policies[0].id)
  const [detail, setDetail] = useState<Person | null>(null)
  const p = policyById(id)
  const limit = limitOf(p), used = usedBy(p.id)
  const hospital = p.type !== 'Outpatient'

  /* On shared policies a person draws on the family limit, so the balance is the family's. */
  const figures = (x: Person) => {
    const own = usedBy(p.id, x.id)
    return p.shared ? { limit: p.familyLimit!, used: own, balance: limit - used } : { limit: x.limit!, used: own, balance: x.limit! - own }
  }

  return (<>
    <PageHead title="Utilization" sub="How much of each limit has been spent, and how much is left.">
      <div style={{ minWidth: 'min(100%, 340px)' }}><Field label="Policy"><Select value={id} onChange={setId} options={policies.map(x => ({ value: x.id, label: policyLabel(x) }))}/></Field></div>
    </PageHead>
    <div className="tab-panel" key={id}>
      <Card title={`${p.type} policy`} sub={p.shared ? 'One limit shared by the family' : 'Each person has their own limit'}>
        <Trio big limit={limit} used={used} balance={limit - used}/>
        <div style={{ marginTop: 16 }}><Meter value={pct(used, limit)} label="Share of limit used"/><p className="muted small" style={{ marginTop: 6 }}>{pct(used, limit)}% of the limit used</p></div>
      </Card>

      <h2 style={{ fontSize: 17 }}>Individual statistics</h2>
      <div className="people">{p.people.map((x, i) => {
        const f = figures(x)
        return (<Card key={x.id} className="person" style={{ animationDelay: `${i * 70}ms` }}>
          <div className="person-head"><span className="avatar">{initials(x.name)}</span><div><b>{x.name}</b><small>{x.relation} · {x.age} years</small></div></div>
          {p.shared
            ? <><div className="trio"><div><small>Utilization</small><b>{pkr(f.used)}</b></div></div>
              <div><Meter value={pct(f.used, f.limit)} label={`${x.name} share of family limit`}/><p className="muted small" style={{ marginTop: 6 }}>{pct(f.used, f.limit)}% of the shared family limit</p></div></>
            : <><Trio {...f}/><Meter value={pct(f.used, f.limit)} label={`${x.name} limit used`}/></>}
          {hospital && <button className="btn sm" style={{ marginTop: 'auto' }} onClick={() => setDetail(x)}><Eye size={14}/>See Details</button>}
        </Card>)
      })}</div>
    </div>

    {detail && <Modal title={detail.name} sub={policyLabel(p)} onClose={() => setDetail(null)}>
      <div className="stack">
        <KV items={[['Gender', detail.gender], ['Relation', detail.relation], ['Age', detail.age], ['Member code', member.memberCode]]}/>
        <div><h3 style={{ fontSize: 15, marginBottom: 4 }}>Core Benefits</h3>
          <p className="muted small" style={{ marginBottom: 10 }}>{p.benefit}{p.shared ? ' · limit and balance are shared by the family' : ''}</p>
          <Trio {...figures(detail)}/></div>
      </div>
    </Modal>}
  </>)
}
