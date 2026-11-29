import { useRef, useState } from 'react'
import { ArrowLeft, Send } from 'lucide-react'
import { Alert, Field, KV, Meter, Modal, Success } from '../ui/kit'
import { claimByNo, poolShortfall, roleOf, totalOf, COMMON_REQUIREMENTS, DECISION_NAMES, MIN_LENGTH, type Decision, type Outcome, type User } from '../data/partner'
import { pct, pkr } from '../lib/format'
import { LARGE_SELECTION, submitDecision } from './inflight'

const HELP: Record<Decision, string> = {
  pool: 'Claims go to finance and are paid from the insurer’s pool.',
  bridge: 'A request goes to the finance head. The company pays and invoices you later.',
  return: 'The claims department corrects the claim or cancels it.',
}

export default function ReviewModal({ user, nos, onClose }: { user: User; nos: string[]; onClose: () => void }) {
  // Snapshot taken when the review opens; claim statuses change once the decision is carried out.
  const [list] = useState(() => nos.map(n => claimByNo(n)!))
  const [total] = useState(() => totalOf(nos))
  const [shortfall] = useState(() => poolShortfall(user.partnerId!, nos))
  const [decision, setDecision] = useState<Decision | ''>('')
  const [reason, setReason] = useState('')
  const [stage, setStage] = useState<'choose' | 'confirm' | 'working' | 'result'>('choose')
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<Outcome | null>(null)
  const watcher = useRef<{ open: boolean } | null>(null)
  const submitted = useRef(false)

  const maker = roleOf(user) === 'reviewer'
  const min = decision ? MIN_LENGTH[decision] : 0
  const ready = decision !== '' && reason.trim().length >= min
  const close = () => { if (watcher.current) watcher.current.open = false; onClose() }

  const submit = () => {
    if (submitted.current || !decision) return
    submitted.current = true
    setStage('working')
    watcher.current = submitDecision({ user, nos, decision, reason }, setProgress, (o, watched) => { if (watched) { setResult(o); setStage('result') } })
  }

  const footer = stage === 'choose'
    ? <><button className="btn" onClick={close}>Cancel</button><button className="btn primary" disabled={!ready} onClick={() => setStage('confirm')}>Continue</button></>
    : stage === 'confirm'
      ? <><button className="btn" onClick={() => setStage('choose')}><ArrowLeft size={14}/>Back</button><button className="btn primary" onClick={submit}><Send size={14}/>{maker ? 'Submit proposal' : 'Submit decision'}</button></>
      : stage === 'working'
        ? (nos.length > LARGE_SELECTION ? <button className="btn" onClick={close}>Continue in background</button> : undefined)
        : <button className="btn primary" onClick={close}>Done</button>

  return (<Modal size="lg" onClose={close} footer={footer}
    title={maker ? 'Review and propose' : 'Review and decide'}
    sub={`${nos.length} ${nos.length === 1 ? 'claim' : 'claims'} · ${pkr(total)}${maker ? ' · your proposal goes to the partner admin' : ''}`}>
    {stage === 'choose' && <div className="stack">
      <div className="table-wrap" style={{ border: '1px solid var(--line)', borderRadius: 14, maxHeight: 200, overflowY: 'auto' }}>
        <table className="table"><thead><tr><th>Claim</th><th>Member</th><th>Payee</th><th className="r">Approved</th></tr></thead>
          <tbody>{list.map(c => <tr key={c.no}><td className="strong nowrap">{c.no}</td><td>{c.member}</td><td>{c.payee}</td><td className="r">{pkr(c.approved)}</td></tr>)}</tbody></table>
      </div>
      <div className="choice-list" role="radiogroup" aria-label="Decision">{(Object.keys(DECISION_NAMES) as Decision[]).map(d => {
        const blocked = d === 'pool' && !!shortfall
        return (<label key={d} className={`choice ${decision === d ? 'on' : ''} ${blocked ? 'disabled' : ''}`}>
          <input type="radio" name="decision" checked={decision === d} disabled={blocked} onChange={() => { setDecision(d); setReason('') }}/>
          <span><b>{DECISION_NAMES[d]}</b><small>{blocked ? shortfall : HELP[d]}</small></span></label>)
      })}</div>
      {decision === 'return' && <div className="chips">{COMMON_REQUIREMENTS.map(r => <button type="button" key={r} className={'chip' + (reason === r ? ' on' : '')} onClick={() => setReason(r)}>{r}</button>)}</div>}
      {(decision === 'bridge' || decision === 'return') && <Field required
        label={decision === 'bridge' ? 'Reason for the finance head' : 'Requirement for the claims department'}
        hint={`At least ${min} characters (${Math.min(reason.trim().length, min)}/${min})`}>
        <textarea value={reason} onChange={e => setReason(e.target.value)}/></Field>}
      {decision === 'pool' && <Field label="Note (optional)"><textarea value={reason} onChange={e => setReason(e.target.value)}/></Field>}
    </div>}

    {stage === 'confirm' && decision && <div className="stack">
      <Alert tone="warn">Please check this summary before you submit.</Alert>
      <KV items={[['Decision', DECISION_NAMES[decision]], ['Number of claims', nos.length], ['Total', pkr(total)], ['Reason', reason.trim() || 'None given']]}/>
    </div>}

    {stage === 'working' && <div className="stack" role="status">
      <div className="cluster"><span className="spinner"/><strong>Processing {progress} of {nos.length} claims</strong></div>
      <Meter value={pct(progress, nos.length)} warnAt={101} label="Progress"/>
    </div>}

    {stage === 'result' && result && (result.error
      ? <Alert tone="bad">{result.error}</Alert>
      : <div className="stack">
        <Success title={maker ? 'Proposal submitted' : !result.done.length ? 'No claims were accepted' : decision === 'pool' ? 'Claims approved' : decision === 'bridge' ? 'Bridge funding requested' : 'Claims sent back'}>
          {result.done.length} of {nos.length} claims processed.{result.ref && <> Reference <strong>{result.ref}</strong>.</>}</Success>
        {!!result.notAccepted.length && <Alert tone="warn"><strong>Finance did not accept:</strong>{result.notAccepted.map(x => <div key={x.no}>{x.no}: {x.reason}</div>)}<div>These claims are still pending review.</div></Alert>}
      </div>)}
  </Modal>)
}
