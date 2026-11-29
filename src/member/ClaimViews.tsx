/* Claim pop-ups shared by the Member and HR portals. */
import { Download, FileText } from 'lucide-react'
import { KV, Modal, Status, toast } from '../ui/kit'
import { DOC_TYPES, policyById, type ClaimDoc, type Submission } from '../data/member'
import { fmtDate, fmtDateTime, pkr } from '../lib/format'
import { downloadDataUrl, downloadPdf } from '../lib/files'

const GROUPS: Record<string, string> = { Invoice: 'Invoices', 'Medical Report': 'Medical Reports', 'Lab Report': 'Lab Reports', Prescription: 'Prescriptions' }

function fetchDoc(d: ClaimDoc, ref: string) {
  // Files added in this session download as uploaded; seeded files are generated samples.
  if (d.url) downloadDataUrl(d.name, d.url)
  else downloadPdf(d.name.replace(/\.\w+$/, '') + '.pdf', d.type + ' (sample)', ['Claim reference: ' + ref, 'File name: ' + d.name, 'This is a sample document for the demo.'])
  toast('Document downloaded')
}

export function SubmissionView({ s, onClose }: { s: Submission; onClose: () => void }) {
  const policy = policyById(s.policyId)
  return (<Modal title={'Claim ' + s.ref} sub={`Submitted by ${s.claimant}`} size="lg" onClose={onClose}>
    <div className="stack">
      <KV items={[['National ID', s.cnic], ['Policy number', policy.no], ['Reference', s.ref], ['Date', fmtDateTime(s.date)], ['Claim amount', pkr(s.amount)]]}/>
      {DOC_TYPES.map(type => {
        const docs = s.docs.filter(d => d.type === type)
        return (<div key={type}><h3 style={{ fontSize: 14, marginBottom: 8 }}>{GROUPS[type]}</h3>
          {!docs.length && <p className="muted small">None attached.</p>}
          <div className="stack" style={{ gap: 8 }}>{docs.map((d, i) => <div className="file-row" key={d.name + i}><FileText size={15}/><span className="name">{d.name}</span>
            <button type="button" className="icon-btn sm" aria-label={'Download ' + d.name} title="Download" onClick={() => fetchDoc(d, s.ref)}><Download size={14}/></button></div>)}</div>
        </div>)
      })}
    </div>
  </Modal>)
}

export type ProcessedView = {
  name: string; relation: string; cnic: string; age: number; policyNo: string; no: string; date: string; service: string
  payable: number; paid: number; provider: string; panel: boolean; from: string; to: string; status: string
}
export function ProcessedClaimView({ c, onClose }: { c: ProcessedView; onClose: () => void }) {
  return (<Modal title={'Claim ' + c.no} sub={<Status value={c.status}/>} size="lg" onClose={onClose}>
    <KV items={[
      ['Name', c.name], ['Relation', c.relation], ['National ID', c.cnic], ['Age', c.age], ['Policy number', c.policyNo], ['Claim number', c.no],
      ['Date', fmtDate(c.date)], ['Service code', c.service], ['Payable amount', pkr(c.payable)], ['Paid amount', pkr(c.paid)],
      ['Service provider', `${c.provider} (${c.panel ? 'Panel' : 'Non-panel'})`], ['Treatment dates', `${fmtDate(c.from)} to ${fmtDate(c.to)}`], ['Claim status', <Status value={c.status}/>],
    ]}/>
  </Modal>)
}
