import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, MinusCircle } from 'lucide-react'
import { Alert, Card, Empty, KV, Modal, PageHead, Status, Tabs, toast } from '../ui/kit'
import DataTable from '../ui/DataTable'
import { claimColumns } from './ClaimTable'
import { bridgeByRef, bridgeOwed, bridges, canTakeOff, claimByNo, financeHeadDecides, partnerById, roleOf, selectForFunding, takeOff, totalOf, type Bridge, type Claim, type User } from '../data/partner'
import { fmtDate, fmtDateTime, pkr } from '../lib/format'

const isOpen = (b: Bridge) => b.status === 'Awaiting finance head' || b.status === 'Awaiting selection'
const poolName = (b: Bridge) => partnerById(b.partnerId)!.pools.find(p => p.code === b.poolCode)?.name || b.poolCode

export function FundingList({ user }: { user: User }) {
  const nav = useNavigate()
  const [tab, setTab] = useState<'open' | 'closed'>('open')
  const mine = bridges.filter(b => b.partnerId === user.partnerId)
  return (<>
    <PageHead title="Bridge funding" sub="Claims the pool cannot cover. The company pays them and invoices the insurer later."/>
    <Tabs label="Requests" value={tab} onChange={setTab} items={[{ id: 'open', label: 'Open', count: mine.filter(isOpen).length }, { id: 'closed', label: 'Closed or not approved', count: mine.filter(b => !isOpen(b)).length }]}/>
    <Card flush key={tab}>
      <DataTable rows={mine.filter(b => isOpen(b) === (tab === 'open'))} rowKey={b => b.ref} emptyTitle="No requests here" emptyText="" columns={[
        { key: 'ref', label: 'Reference', render: b => <Link className="link" to={'/partner/funding/' + b.ref}>{b.ref}</Link> },
        { key: 'pool', label: 'Pool', render: poolName },
        { key: 'date', label: 'Date', sort: b => b.at, render: b => fmtDate(b.at) },
        { key: 'claims', label: 'Claims', right: true, render: b => b.claimNos.length },
        { key: 'requested', label: 'Requested', right: true, sort: b => b.requested, render: b => pkr(b.requested) },
        { key: 'selected', label: 'Selected', right: true, render: b => pkr(b.selected) },
        { key: 'owed', label: 'Owed', right: true, render: b => pkr(bridgeOwed(b)) },
        { key: 'status', label: 'Status', render: b => <Status value={b.status}/> },
        { key: 'open', label: 'Action', right: true, render: b => <button className="btn sm" onClick={() => nav('/partner/funding/' + b.ref)}>Open<ArrowRight size={13}/></button> },
      ]}/>
    </Card>
  </>)
}

export function FundingDetail({ user }: { user: User }) {
  const { ref = '' } = useParams()
  const found = bridgeByRef(ref)
  const b = found?.partnerId === user.partnerId ? found : undefined
  const [selected, setSelected] = useState(new Set<string>())
  const [confirm, setConfirm] = useState(false)
  const [removing, setRemoving] = useState<Claim | null>(null)
  if (!b) return <Card><Empty title="Request not found" text="It does not exist or belongs to another insurer."><Link className="btn primary" to="/partner/funding">Back to bridge funding</Link></Empty></Card>

  const admin = roleOf(user) === 'admin'
  const selecting = admin && b.status === 'Awaiting selection'
  const list = b.claimNos.map(n => claimByNo(n)!).filter(Boolean)
  const picked = b.claimNos.filter(n => selected.has(n))

  const columns = admin ? [...claimColumns.filter(c => c.key !== 'source'), {
    key: 'off', label: 'Action', right: true,
    render: (c: Claim) => (canTakeOff(b, c) ? <button className="btn sm danger" onClick={() => setRemoving(c)}><MinusCircle size={13}/>Take off</button> : <span className="muted small">None</span>),
  }] : claimColumns

  const submitSelection = () => {
    const out = selectForFunding(user, b, picked)
    setConfirm(false); setSelected(new Set())
    toast(out.error || `${out.done.length} claims approved for bridge funding`, out.error ? 'info' : 'ok')
  }

  return (<>
    <Link className="link" style={{ alignSelf: 'flex-start' }} to="/partner/funding"><ArrowLeft size={14}/>All requests</Link>
    <PageHead title={'Request ' + b.ref} sub={`${poolName(b)} · requested ${fmtDate(b.at)}`}><Status value={b.status}/></PageHead>
    <Card>
      <div className="stack">
        <div className="trio big"><div><small>Requested amount</small><b>{pkr(b.requested)}</b></div><div><small>Selected for funding</small><b>{pkr(b.selected)}</b></div><div><small>Owed to the company</small><b>{pkr(bridgeOwed(b))}</b></div></div>
        <KV items={[['Finance head’s decision', b.status === 'Awaiting finance head' ? 'Waiting' : b.status === 'Not approved' ? 'Not approved' : 'Approved'], ['Finance head’s note', b.financeNote || 'None yet'], ['Reason given', b.reason], ['Owed covers', 'Claims the company has paid and will invoice']]}/>
      </div>
    </Card>
    {selecting && <Alert tone="ok">Select all or some of the claims. You can do this once. Claims you leave out return to pending review.</Alert>}
    <Card flush title="Claims on this request">
      <DataTable columns={columns} rows={list} rowKey={c => c.no} pageSize={10} emptyTitle="No claims on this request" emptyText="Released claims return to pending review."
        {...(selecting ? { selected, onSelect: setSelected } : {})}/>
    </Card>
    {selecting && <div className="select-bar"><span><strong>{picked.length} of {list.length} selected</strong> · {pkr(totalOf(picked))}</span>
      <button className="btn sm primary" disabled={!picked.length} onClick={() => setConfirm(true)}><Check size={14}/>Fund selected claims</button></div>}
    <Card title="Request history">
      <ol className="timeline">{[...b.history].reverse().map((h, i) => <li key={i}><b>{h.event}{h.amount !== undefined && ` · ${pkr(h.amount)}`}</b><small>{fmtDateTime(h.at)} · {h.by}</small>{h.note && <p>{h.note}</p>}</li>)}</ol>
    </Card>
    {b.status === 'Awaiting finance head' && <div className="demo-strip"><div><b>Demo control.</b> Stands in for the company’s finance head.</div>
      <button className="btn sm" onClick={() => { financeHeadDecides(b, true); toast('Finance head approved the request') }}>Finance head approves</button>
      <button className="btn sm" onClick={() => { financeHeadDecides(b, false); toast('Finance head did not approve', 'info') }}>Finance head rejects</button></div>}

    {confirm && <Modal title="Confirm your selection" size="sm" onClose={() => setConfirm(false)}
      footer={<><button className="btn" onClick={() => setConfirm(false)}>Back</button><button className="btn primary" onClick={submitSelection}>Confirm selection</button></>}>
      <KV items={[['Claims to fund', picked.length], ['Total', pkr(totalOf(picked))], ['Returned to review', list.length - picked.length]]}/>
      <p className="muted small" style={{ marginTop: 14 }}>This closes the request and cannot be repeated.</p>
    </Modal>}
    {removing && <Modal title={`Take off ${removing.no}?`} size="sm" onClose={() => setRemoving(null)}
      footer={<><button className="btn" onClick={() => setRemoving(null)}>Cancel</button><button className="btn primary" onClick={() => { const out = takeOff(user, b, removing.no); setRemoving(null); toast(out.error || 'Claim returned to pending review', out.error ? 'info' : 'ok') }}>Take off request</button></>}>
      <p>{removing.member}, {pkr(removing.approved)}. The claim returns to pending review.</p>
    </Modal>}
  </>)
}
