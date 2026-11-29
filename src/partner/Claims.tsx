import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, ClipboardCheck } from 'lucide-react'
import { Card, Field, PageHead, Select, Tabs, toast } from '../ui/kit'
import { Filters, useFilters } from '../ui/DataTable'
import ClaimTable from './ClaimTable'
import ReviewModal from './ReviewModal'
import { processing } from './inflight'
import { awaitingClaimsDept, claims, receiveFromClaimsDept, roleOf, totalOf, type Claim, type User } from '../data/partner'
import { has, pkr } from '../lib/format'

const STAGES = ['Pending review', 'Pending approval', 'Bridge funding', 'Approved', 'In payment', 'Paid', 'Returned', 'Closed', 'All']
const inStage = (c: Claim, s: string) => (s === 'All' ? true : s === 'Closed' ? c.status === 'Cancelled' || c.status === 'Superseded' : c.status === s)
const EMPTY = { type: '', clientType: '', client: '', payee: '', from: '', to: '' }

export default function Claims({ user }: { user: User }) {
  const [params, setParams] = useSearchParams()
  const wanted = params.get('stage') || ''
  const stage = STAGES.includes(wanted) ? wanted : 'Pending review'
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(new Set<string>())
  const [reviewing, setReviewing] = useState<string[] | null>(null)
  const f = useFilters(EMPTY)
  const a = f.applied
  const mine = claims.filter(c => c.partnerId === user.partnerId)
  const clients = Array.from(new Set(mine.map(c => c.client))).sort()

  const matching = mine.filter(c => has(`${c.no} ${c.member} ${c.policy} ${c.payee}`, query)
    && (!a.type || c.type === a.type) && (!a.clientType || c.clientType === a.clientType) && (!a.client || c.client === a.client)
    && (!a.payee || c.payeeType === a.payee) && (!a.from || c.received >= a.from) && (!a.to || c.received <= a.to))
  const rows = matching.filter(c => inStage(c, stage))

  const canAct = roleOf(user) === 'admin' || roleOf(user) === 'reviewer'
  const selectable = canAct && stage === 'Pending review'
  const reviewable = (c: Claim) => c.status === 'Pending review' && !processing.has(c.no)
  // Only claims still visible and still reviewable stay selected.
  const picked = selectable ? rows.filter(c => selected.has(c.no) && reviewable(c)).map(c => c.no) : []
  useEffect(() => setSelected(new Set()), [stage])
  const incoming = user.partnerId === 'jub' ? awaitingClaimsDept().length : 0
  const any = (label: string, values: string[]) => [{ value: '', label }, ...values]

  return (<>
    <PageHead title="Claims" sub={canAct ? 'Review valid claims from the claims department and follow each one to payment.' : 'You have read-only access to every claim for your company.'}/>
    {incoming > 0 && <div className="demo-strip"><div><b>Demo control.</b> {incoming} member {incoming === 1 ? 'claim is' : 'claims are'} with the claims department for validation.</div>
      <button className="btn sm" onClick={() => toast(`${receiveFromClaimsDept()} validated claims received`)}>Send them to the portal</button></div>}
    <Tabs label="Claim stage" value={stage} onChange={s => setParams({ stage: s }, { replace: true })} items={STAGES.map(s => ({ id: s, label: s, count: matching.filter(c => inStage(c, s)).length }))}/>
    <Card flush>
      <div className="toolbar"><div className="input-icon" style={{ flex: '1 1 260px', maxWidth: 440 }}><Search size={16}/>
        <input className="input" aria-label="Search claims" placeholder="Search by claim number, member, policy or payee" value={query} onChange={e => setQuery(e.target.value)}/></div></div>
      <Filters active={f.active} onClear={f.clear}>
        <Field label="Claim type"><Select value={f.draft.type} onChange={f.set('type')} options={any('All types', ['Cashless', 'Reimbursement'])}/></Field>
        <Field label="Client type"><Select value={f.draft.clientType} onChange={f.set('clientType')} options={any('All client types', ['Corporate', 'Individual'])}/></Field>
        <Field label="Client"><Select value={f.draft.client} onChange={f.set('client')} options={any('All clients', clients)}/></Field>
        <Field label="Payee type"><Select value={f.draft.payee} onChange={f.set('payee')} options={any('All payees', ['Hospital', 'Member'])}/></Field>
        <Field label="Received from"><input type="date" value={f.draft.from} onChange={e => f.set('from')(e.target.value)}/></Field>
        <Field label="Received to"><input type="date" value={f.draft.to} onChange={e => f.set('to')(e.target.value)}/></Field>
      </Filters>
      <ClaimTable key={stage} rows={rows} pageSize={10} {...(selectable ? { selected, onSelect: setSelected, canSelect: reviewable } : {})}/>
    </Card>
    {picked.length > 0 && <div className="select-bar" role="status">
      <span><strong>{picked.length} selected</strong> · combined total <strong>{pkr(totalOf(picked))}</strong></span>
      <div className="cluster"><button className="btn sm ghost" onClick={() => setSelected(new Set())}>Clear</button><button className="btn sm primary" onClick={() => setReviewing(picked)}><ClipboardCheck size={14}/>Review selected</button></div>
    </div>}
    {reviewing && <ReviewModal user={user} nos={reviewing} onClose={() => setReviewing(null)}/>}
  </>)
}
