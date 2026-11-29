import { Link } from 'react-router-dom'
import DataTable, { type Column } from '../ui/DataTable'
import { Status } from '../ui/kit'
import type { Claim } from '../data/partner'
import { fmtDate, pkr } from '../lib/format'
import { processing } from './inflight'

export const claimColumns: Column<Claim>[] = [
  { key: 'no', label: 'Claim', sort: c => c.no, render: c => <><Link className="link" to={`/partner/claims/${c.no}`}>{c.no}</Link><span className="sub">{c.type}</span></> },
  { key: 'client', label: 'Client and member', render: c => <><span className="strong">{c.member}</span><span className="sub">{c.client}</span></> },
  { key: 'payee', label: 'Payee', render: c => <>{c.payee}<span className="sub">{c.payeeType}</span></> },
  { key: 'amount', label: 'Approved', right: true, sort: c => c.approved, render: c => <span className="strong">{pkr(c.approved)}</span> },
  { key: 'status', label: 'Status', render: c => <span className="cluster" style={{ gap: 5, display: 'inline-flex' }}><Status value={processing.has(c.no) ? 'Under process' : c.status}/>{c.paymentFlag && <Status value={c.paymentFlag}/>}</span> },
  { key: 'source', label: 'Source', render: c => c.source || <span className="muted">Not set</span> },
  { key: 'date', label: 'Date', sort: c => c.paidOn || c.received, render: c => <>{fmtDate(c.paidOn || c.received)}<span className="sub">{c.paidOn ? 'Paid' : 'Received'}</span></> },
]

export default function ClaimTable({ rows, ...rest }: { rows: Claim[]; pageSize?: number; selected?: Set<string>; onSelect?: (s: Set<string>) => void; canSelect?: (c: Claim) => boolean }) {
  return <DataTable columns={claimColumns} rows={rows} rowKey={c => c.no} defaultSort={{ key: 'date', desc: true }} emptyTitle="No claims here" emptyText="Nothing matches this stage and these filters." {...rest}/>
}
