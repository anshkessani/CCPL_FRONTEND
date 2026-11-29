import { useState } from 'react'
import { Download, UserRound } from 'lucide-react'
import { Accordion, Card, Empty, Field, KV, PageHead, Select } from '../ui/kit'
import { member, policies, policyById, policyLabel } from '../data/member'
import { fmtDate, initials } from '../lib/format'
import { saveCard } from './InsuranceCard'

export default function Profile() {
  const [id, setId] = useState(policies[0].id)
  const p = policyById(id)
  const dependents = p.people.filter(x => x.relation !== 'Self')
  return (<>
    <PageHead title="My profile" sub="Your personal record and policy details. To correct something here, ask your HR team."/>
    <div className="grid wide-right top">
      <Card title="Personal card" action={<span className="tile-icon" role="img" aria-label={member.employer + ' logo'} title={member.employer} style={{ fontWeight: 800 }}>{initials(member.employer)}</span>}>
        <div className="stack" style={{ alignItems: 'center', textAlign: 'center' }}>
          <span className="avatar lg" role="img" aria-label="Photo placeholder"><UserRound size={40}/></span>
          <div><h2 style={{ fontSize: 20 }}>{member.name}</h2><p className="muted small">{member.employer}</p></div>
        </div>
        <div style={{ margin: '20px 0' }}><KV items={[['National ID', member.cnic], ['Email', member.email], ['Contact number', member.phone], ['Date of birth', fmtDate(member.dob)], ['Gender', member.gender], ['Age', member.age]]}/></div>
        <button className="btn primary block" onClick={() => saveCard(p)}><Download size={16}/>Download Card</button>
      </Card>

      <div className="stack">
        <Card title="Policy details" sub="Choose a policy to see its details">
          <div className="stack">
            <Field label="Policy"><Select value={id} onChange={setId} options={policies.map(x => ({ value: x.id, label: policyLabel(x) }))}/></Field>
            <div className="tab-panel" key={id}><KV items={[
              ['Relation', 'Self'], ['Number of dependents', dependents.length], ['Plan code', p.planCode], ['Document number', p.documentNo],
              ['Member code', member.memberCode], ['Policy number', p.no], ['Effective date', fmtDate(p.effective)], ['Expiry date', fmtDate(p.expiry)],
            ]}/></div>
          </div>
        </Card>
        <Card title="Dependents" sub="Open a row to see the full record">
          {!dependents.length && <Empty title="No dependents on this policy"/>}
          <div>{dependents.map(d => <Accordion key={p.id + d.id} title={<><span className="avatar">{initials(d.name)}</span><span>{d.name} · <span className="muted">{d.relation}</span></span></>}>
            <KV items={[['Name', d.name], ['Date of birth', fmtDate(d.dob)], ['Gender', d.gender], ['Age', d.age], ['Member code', member.memberCode], ['Plan code', p.planCode], ['Document number', p.documentNo]]}/>
          </Accordion>)}</div>
        </Card>
      </div>
    </div>
  </>)
}
