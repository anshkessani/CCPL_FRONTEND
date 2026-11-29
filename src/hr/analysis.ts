/* Figures for the HR portal, all derived from the same claim records. */
import { type HrClaim, MONTHS, monthIndex } from '../data/hr'
import { sum } from '../lib/format'

export const isOpen = (c: HrClaim) => c.status === 'Valid Claim' || c.status === 'Pre-Authorization' || c.status === 'Requirement'

export function totals(list: HrClaim[]) {
  const of = (f: (c: HrClaim) => boolean) => list.filter(f)
  const paid = of(c => c.status === 'Paid'), open = of(isOpen)
  return {
    claims: list.length,
    paidCount: paid.length,
    paidAmount: sum(paid, c => c.paid),
    outstandingCount: open.length,
    outstandingAmount: sum(open, c => c.payable),
    reimbursement: of(c => c.type === 'Reimbursement').length,
    cashless: of(c => c.type === 'Cashless').length,
    preAuth: of(c => c.status === 'Pre-Authorization').length,
    requirement: of(c => c.status === 'Requirement').length,
    rejected: of(c => c.status === 'Rejected Claim').length,
    payable: sum(list, c => c.payable),
    /** Saving is what was claimed but not payable, on claims that were accepted. */
    saving: sum(list.filter(c => c.status !== 'Rejected Claim'), c => c.claimed - c.payable),
  }
}

export function groupBy(list: HrClaim[], key: (c: HrClaim) => string) {
  const map = new Map<string, HrClaim[]>()
  list.forEach(c => { const k = key(c); map.set(k, [...(map.get(k) || []), c]) })
  return [...map.entries()].map(([name, rows]) => ({ name, rows, count: rows.length, payable: sum(rows, c => c.payable) }))
}

/** Payable amount and number of claims for each label, in the given order. */
export const measure = (list: HrClaim[], labels: string[], key: (c: HrClaim) => string) =>
  labels.map(n => { const rows = list.filter(c => key(c) === n); return { n, Payable: sum(rows, c => c.payable), Claims: rows.length } })

export const RELATIONS = ['Self', 'Spouse', 'Son', 'Daughter', 'Mother', 'Father']
export const AGE_BANDS = ['0-18', '19-30', '31-45', '46-60', '60+']
export const ageBand = (age: number) => (age <= 18 ? '0-18' : age <= 30 ? '19-30' : age <= 45 ? '31-45' : age <= 60 ? '46-60' : '60+')

export const byMonth = (list: HrClaim[]) => MONTHS.map((m, i) => {
  const rows = list.filter(c => monthIndex(c.date) === i)
  return { m, Reported: rows.length, Paid: rows.filter(c => c.status === 'Paid').length, Payable: sum(rows, c => c.payable), 'Paid amount': sum(rows, c => c.paid), Claims: rows.length }
})

export const top = <T,>(rows: T[], score: (r: T) => number, n = 5) => [...rows].sort((a, b) => score(b) - score(a)).slice(0, n)
