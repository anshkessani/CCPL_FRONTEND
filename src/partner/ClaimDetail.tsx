import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ClipboardCheck } from 'lucide-react'
import { Alert, Card, Empty, KV, PageHead, Status, toast } from '../ui/kit'
import ReviewModal from './ReviewModal'
import { processing } from './inflight'
import { advancePayment, claimByNo, partnerById, proposals, receiveCorrection, roleOf, type User } from '../data/partner'
import { fmtDate, fmtDateTime, pkr } from '../lib/format'
import { commit } from '../lib/store'

export default function ClaimDetail({ user }: { user: User }) {
  const { no = '' } = useParams()
  const nav = useNavigate()
  const [reviewing, setReviewing] = useState(false)
  const found = claimByNo(no)
  // Users only ever see their own insurer's claims.
  const c = found?.partnerId === user.partnerId ? found : undefined
  if (!c) return <Card><Empty title="Claim not found" text="It does not exist or belongs to another insurer."><Link className="btn primary" to="/partner/claims">Back to claims</Link></Empty></Card>

  const pool = partnerById(c.partnerId)!.pools.find(p => p.code === c.poolCode)
  const proposal = proposals.find(p => p.status === 'pending' && p.claimNos.includes(c.no))
  const role = roleOf(user)
  const canReview = (role === 'admin' || role === 'reviewer') && c.status === 'Pending review' && !processing.has(c.no)

  return (<>
    <button className="link" style={{ alignSelf: 'flex-start' }} onClick={() => (window.history.state?.idx > 0 ? nav(-1) : nav('/partner/claims'))}><ArrowLeft size={14}/>Back</button>
    <PageHead title={'Claim ' + c.no} sub={`${c.type} claim · ${c.member} · ${c.client}`}>
      <Status value={c.status}/>{c.paymentFlag && <Status value={c.paymentFlag}/>}
      {canReview && <button className="btn primary" onClick={() => setReviewing(true)}><ClipboardCheck size={15}/>{role === 'admin' ? 'Review and decide' : 'Review and propose'}</button>}
    </PageHead>

    {c.requirement && <Alert tone="warn"><strong>Sent back to the claims department:</strong> {c.requirement}</Alert>}
    {proposal && <Alert><strong>Waiting for the partner admin.</strong> Proposed by {proposal.byName} in <Link className="link" to="/partner/approvals">{proposal.ref}</Link>.</Alert>}
    {c.bridgeRef && <Alert>Linked to bridge funding request <Link className="link" to={'/partner/funding/' + c.bridgeRef}>{c.bridgeRef}</Link>.</Alert>}

    <div className="grid wide-left top">
      <div className="stack">
        <Card title="Amounts">
          <div className="trio big"><div><small>Claimed</small><b>{pkr(c.claimed)}</b></div><div><small>Deductions</small><b>{pkr(c.claimed - c.approved)}</b></div><div><small>Approved</small><b>{pkr(c.approved)}</b></div></div>
          <div className="list" style={{ marginTop: 10 }}>
            {!c.deductions.length && <p className="muted small">No deductions on this claim.</p>}
            {c.deductions.map(d => <div className="row-item" key={d.reason}><span className="grow">{d.reason}</span><strong className="num">− {pkr(d.amount)}</strong></div>)}
          </div>
        </Card>
        <Card title="Claim details">
          <KV items={[
            ['Client', `${c.client} (${c.clientType})`], ['Member', c.member], ['Policy', c.policy], ['Payee', `${c.payee} (${c.payeeType})`], ['Claim type', c.type],
            ['Pool', pool?.name || c.poolCode], ['Source of money', c.source || 'Not decided'], ['Received', fmtDate(c.received)],
            ['Decided by', c.decidedBy || 'Not decided'], ['Decided at', fmtDateTime(c.decidedAt)],
            ...(c.status === 'Paid' ? [['Payment date', fmtDate(c.paidOn)], ['Payment reference', c.paymentRef]] as [string, React.ReactNode][] : []),
          ]}/>
        </Card>
        <Card title="Earlier versions" sub={`This is version ${c.versions.length + 1}`}>
          {!c.versions.length && <p className="muted small">This claim has not been replaced.</p>}
          <div className="list">{c.versions.map(v => <div className="row-item" key={v.version}><div className="grow"><b>Version {v.version} · {fmtDate(v.date)}</b><small>{v.note}</small></div><div className="end"><b>{pkr(v.approved)}</b><Status value="Superseded"/></div></div>)}</div>
        </Card>
      </div>
      <Card title="Timeline">
        <ol className="timeline">{[...c.timeline].reverse().map((t, i) => <li key={i}><b>{t.event}</b><small>{fmtDateTime(t.at)} · {t.by}</small>{t.note && <p>{t.note}</p>}</li>)}</ol>
      </Card>
    </div>

    {(c.status === 'Approved' || c.status === 'In payment') && <div className="demo-strip"><div><b>Demo control.</b> Stands in for the finance system reporting payment progress.</div>
      <button className="btn sm" onClick={() => { advancePayment(c); toast(`${c.no} is now ${c.status.toLowerCase()}`) }}>{c.status === 'Approved' ? 'Finance starts payment' : 'Finance confirms payment'}</button>
      {c.status === 'In payment' && <button className="btn sm" onClick={() => { c.paymentFlag = c.paymentFlag === 'Payment on hold' ? 'Payment being redone' : 'Payment on hold'; commit() }}>Report payment problem</button>}</div>}
    {c.status === 'Returned' && <div className="demo-strip"><div><b>Demo control.</b> Stands in for the claims department sending a corrected version.</div>
      <button className="btn sm" onClick={() => { receiveCorrection(c); toast('Corrected version received') }}>Receive corrected version</button></div>}

    {reviewing && <ReviewModal user={user} nos={[c.no]} onClose={() => setReviewing(false)}/>}
  </>)
}
