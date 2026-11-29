import { useState } from 'react'
import { Check, X, Undo2, Eye } from 'lucide-react'
import { Alert, Card, Field, KV, Modal, PageHead, Status, Tabs, toast } from '../ui/kit'
import DataTable from '../ui/DataTable'
import ClaimTable from './ClaimTable'
import { approveProposal, claimByNo, closeProposal, proposals, roleOf, DECISION_NAMES, REJECT_MIN, type Outcome, type Proposal, type User } from '../data/partner'
import { fmtDateTime, pkr } from '../lib/format'

function ProposalView({ p, user, onClose }: { p: Proposal; user: User; onClose: () => void }) {
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const pending = p.status === 'pending'
  const own = p.byEmail === user.email
  const canDecide = pending && roleOf(user) === 'admin' && !own
  const finish = (o: Outcome, message: string) => { setOutcome(o); setRejecting(false); if (!o.error) toast(message) }

  const footer = !pending ? undefined
    : rejecting ? <><button className="btn" onClick={() => setRejecting(false)}>Cancel</button><button className="btn primary" disabled={reason.trim().length < REJECT_MIN} onClick={() => finish(closeProposal(user, p, 'rejected', reason), 'Proposal rejected')}>Confirm rejection</button></>
      : canDecide ? <><button className="btn danger" onClick={() => setRejecting(true)}><X size={14}/>Reject</button><button className="btn primary" onClick={() => finish(approveProposal(user, p), 'Proposal approved')}><Check size={14}/>Approve</button></>
        : own && roleOf(user) !== 'viewer' ? <button className="btn danger" onClick={() => finish(closeProposal(user, p, 'withdrawn'), 'Proposal withdrawn')}><Undo2 size={14}/>Withdraw proposal</button>
          : undefined

  return (<Modal size="lg" title={'Proposal ' + p.ref} sub={<Status value={p.status}/>} onClose={onClose} footer={footer}>
    <div className="stack">
      <KV items={[['Decision', DECISION_NAMES[p.decision]], ['Claims', p.claimNos.length], ['Total', pkr(p.total)], ['Proposed by', p.byName], ['Date', fmtDateTime(p.at)], ['Reason', p.reason || 'None given'],
        ...(p.closedBy ? [['Closed by', p.closedBy]] as [string, string][] : []), ...(p.rejectReason ? [['Rejection reason', p.rejectReason]] as [string, string][] : [])]}/>
      {outcome?.error && <Alert tone="bad">{outcome.error}</Alert>}
      {!!outcome?.notAccepted.length && <Alert tone="warn"><strong>Finance did not accept:</strong>{outcome.notAccepted.map(x => <div key={x.no}>{x.no}: {x.reason}</div>)}</Alert>}
      {pending && own && <Alert>Nobody can approve their own proposal. You can withdraw it while it is pending.</Alert>}
      <div style={{ border: '1px solid var(--line)', borderRadius: 14, overflow: 'hidden' }}><ClaimTable rows={p.claimNos.map(n => claimByNo(n)!)} pageSize={5}/></div>
      {rejecting && <Field label="Reason for rejecting (the reviewer will see it)" required hint={`At least ${REJECT_MIN} characters`}><textarea autoFocus value={reason} onChange={e => setReason(e.target.value)}/></Field>}
    </div>
  </Modal>)
}

export default function Approvals({ user }: { user: User }) {
  const [tab, setTab] = useState<'waiting' | 'past'>('waiting')
  const [open, setOpen] = useState<Proposal | null>(null)
  const mine = proposals.filter(p => p.partnerId === user.partnerId)
  const waiting = mine.filter(p => p.status === 'pending')
  const past = mine.filter(p => p.status !== 'pending')
  return (<>
    <PageHead title="Approvals" sub="Reviewers propose a decision. A partner admin who did not propose it approves or rejects."/>
    <Tabs label="Proposals" value={tab} onChange={setTab} items={[{ id: 'waiting', label: 'Waiting', count: waiting.length }, { id: 'past', label: 'Past proposals', count: past.length }]}/>
    <Card flush key={tab}>
      <DataTable rows={tab === 'waiting' ? waiting : past} rowKey={p => p.ref} emptyTitle={tab === 'waiting' ? 'Nothing is waiting' : 'No past proposals'} emptyText={tab === 'waiting' ? 'New proposals from reviewers appear here.' : ''} columns={[
        { key: 'ref', label: 'Reference', render: p => <button className="link" onClick={() => setOpen(p)}>{p.ref}</button> },
        { key: 'decision', label: 'Decision', render: p => DECISION_NAMES[p.decision] },
        { key: 'claims', label: 'Claims', right: true, render: p => p.claimNos.length },
        { key: 'total', label: 'Total', right: true, sort: p => p.total, render: p => pkr(p.total) },
        { key: 'by', label: 'Proposed by', render: p => p.byName },
        { key: 'date', label: 'Date', sort: p => p.at, render: p => fmtDateTime(p.at) },
        { key: 'reason', label: 'Reason', render: p => p.reason || <span className="muted">None given</span> },
        { key: 'status', label: 'Status', render: p => <Status value={p.status}/> },
        { key: 'open', label: 'Action', right: true, render: p => <button className="btn sm" onClick={() => setOpen(p)}><Eye size={13}/>Open</button> },
      ]}/>
    </Card>
    {open && <ProposalView p={open} user={user} onClose={() => setOpen(null)}/>}
  </>)
}
