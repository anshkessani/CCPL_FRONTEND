/* Filters shared by "All Approvals" and "Submitted Bills". */
import { Field, Select } from '../ui/kit'
import { Filters, useFilters } from '../ui/DataTable'
import { DIAGNOSES } from '../data/provider'
import { formatCnic, has } from '../lib/format'

const EMPTY = { no: '', patient: '', nid: '', card: '', diagnosis: '', date: '' }
type Record = { claimNo: string; patient: string; nationalId: string; cardNo: string; diagnosis: string }

export function useHistoryFilters<T extends Record>(list: T[], dateOf: (r: T) => string) {
  const f = useFilters(EMPTY)
  const a = f.applied
  const rows = list.filter(r => has(r.claimNo, a.no) && has(r.patient, a.patient) && has(r.nationalId, a.nid) && has(r.cardNo, a.card)
    && (!a.diagnosis || r.diagnosis === a.diagnosis) && (!a.date || dateOf(r).startsWith(a.date)))
  const diagnoses = Array.from(new Set([...DIAGNOSES, ...list.map(r => r.diagnosis)]))
  const panel = (<Filters active={f.active} onClear={f.clear}>
    <Field label="Claim number"><input value={f.draft.no} onChange={e => f.set('no')(e.target.value)}/></Field>
    <Field label="Patient name"><input value={f.draft.patient} onChange={e => f.set('patient')(e.target.value)}/></Field>
    <Field label="National ID"><input inputMode="numeric" placeholder="00000-0000000-0" value={f.draft.nid} onChange={e => f.set('nid')(formatCnic(e.target.value))}/></Field>
    <Field label="Card number"><input value={f.draft.card} onChange={e => f.set('card')(e.target.value)}/></Field>
    <Field label="Diagnosis"><Select value={f.draft.diagnosis} onChange={f.set('diagnosis')} options={[{ value: '', label: 'All diagnoses' }, ...diagnoses]}/></Field>
    <Field label="Submission date"><input type="date" value={f.draft.date} onChange={e => f.set('date')(e.target.value)}/></Field>
  </Filters>)
  return { rows, panel }
}
