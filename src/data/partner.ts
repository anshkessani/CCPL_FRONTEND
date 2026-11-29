import { COMPANY } from './common'
import { member, policyById, processed, submissions } from './member'
import { commit } from '../lib/store'
import { isoNow, isoToday, sum, pkr } from '../lib/format'

/* ---------- Types ---------- */
export type Role = 'admin' | 'reviewer' | 'viewer' | 'portal'
export const ROLE_NAMES: Record<Role, string> = { admin: 'Partner admin', reviewer: 'Partner reviewer', viewer: 'Partner viewer', portal: 'Portal administrator' }
export type User = { email: string; name: string; partnerId: string | null; roles: Role[]; status: 'Active' | 'Disabled' }
export type Pool = { code: string; name: string; balance: number }
export type Partner = { id: string; code: string; name: string; email: string; status: 'Active' | 'Suspended'; pools: Pool[] }

export type Stage = 'Pending review' | 'Pending approval' | 'Bridge funding' | 'Approved' | 'In payment' | 'Paid' | 'Returned' | 'Cancelled' | 'Superseded'
export type Decision = 'pool' | 'bridge' | 'return'
export const DECISION_NAMES: Record<Decision, string> = { pool: 'Approve and pay from the pool', bridge: 'Send for bridge funding', return: 'Send back to the claims department' }
export const MIN_LENGTH: Record<Decision, number> = { pool: 0, bridge: 10, return: 5 }
export const REJECT_MIN = 5
export const COMMON_REQUIREMENTS = ['Discharge summary missing', 'Charges above contract tariff', 'Possible duplicate', 'Policy not in force', 'Pre-existing condition']

export type TimelineEvent = { event: string; at: string; by: string; note?: string }
export type Version = { version: number; claimed: number; approved: number; date: string; note: string }
export type Claim = {
  no: string; partnerId: string; poolCode: string; type: 'Cashless' | 'Reimbursement'; clientType: 'Corporate' | 'Individual'
  client: string; member: string; policy: string; payeeType: 'Hospital' | 'Member'; payee: string
  claimed: number; deductions: { amount: number; reason: string }[]; approved: number
  status: Stage; source?: 'Pool' | 'Bridge funding'; received: string
  decidedBy?: string; decidedAt?: string; paidOn?: string; paymentRef?: string; paymentFlag?: 'Payment on hold' | 'Payment being redone'
  requirement?: string; bridgeRef?: string; versions: Version[]; timeline: TimelineEvent[]
  /** Set when finance would refuse the claim, to show the "not accepted" result. */
  financeBlock?: string
  /** Links back to a Member Portal submission. */
  submissionRef?: string
}
export type Proposal = {
  ref: string; partnerId: string; decision: Decision; claimNos: string[]; total: number; byEmail: string; byName: string; at: string; reason: string
  status: 'pending' | 'approved' | 'rejected' | 'withdrawn'; closedBy?: string; rejectReason?: string
}
export type BridgeStatus = 'Awaiting finance head' | 'Awaiting selection' | 'Closed' | 'Not approved'
export type Bridge = {
  ref: string; partnerId: string; poolCode: string; at: string; reason: string; claimNos: string[]; requested: number; selected: number
  status: BridgeStatus; financeNote?: string; history: (TimelineEvent & { amount?: number })[]
}

/* ---------- Partners and users ---------- */
export const PARTNER_PASSWORD = 'Partner@1234'
export const partners: Partner[] = [
  { id: 'jub', code: 'JUB', name: 'Jubilee Health Insurance', email: 'claims@jubilee.example', status: 'Active', pools: [{ code: 'JUB-MAIN', name: 'Main claims pool', balance: 3200000 }, { code: 'JUB-CORP', name: 'Corporate pool', balance: 560000 }] },
  { id: 'efu', code: 'EFU', name: 'EFU Health Insurance', email: 'claims@efu.example', status: 'Active', pools: [{ code: 'EFU-MAIN', name: 'Main claims pool', balance: 2100000 }] },
]
export const users: User[] = [
  { email: 'admin@jubilee.example', name: 'Imran Sheikh', partnerId: 'jub', roles: ['admin'], status: 'Active' },
  { email: 'reviewer@jubilee.example', name: 'Saima Yousuf', partnerId: 'jub', roles: ['reviewer'], status: 'Active' },
  { email: 'viewer@jubilee.example', name: 'Bilal Javed', partnerId: 'jub', roles: ['viewer'], status: 'Active' },
  { email: 'former@jubilee.example', name: 'Adnan Qureshi', partnerId: 'jub', roles: ['reviewer'], status: 'Disabled' },
  { email: 'admin@efu.example', name: 'Nadia Hashmi', partnerId: 'efu', roles: ['admin'], status: 'Active' },
  { email: 'ops@crescentcare.example', name: 'Rehan Aslam', partnerId: null, roles: ['portal'], status: 'Active' },
]
export const userByEmail = (email: string) => users.find(u => u.email.toLowerCase() === email.toLowerCase())
export const partnerById = (id: string | null) => partners.find(p => p.id === id)
export const roleOf = (u: User): Role => (['portal', 'admin', 'reviewer', 'viewer'] as Role[]).find(r => u.roles.includes(r)) || 'viewer'

/* ---------- Seed claims ---------- */
const CLAIMS_DEPT = 'Claims department'
const FINANCE = 'Finance'
const ev = (event: string, at: string, by: string, note?: string): TimelineEvent => ({ event, at, by, note })

type Seed = {
  no: string; client: string; member: string; payee?: string; claimed: number; cut?: [number, string][]; status: Stage; received: string
  pool?: string; partner?: string; source?: Claim['source']; requirement?: string; bridgeRef?: string; flag?: Claim['paymentFlag']; block?: string; versions?: Version[]
}
const INDIVIDUALS = ['Kiran Baig', 'Waleed Akram']

function build(s: Seed): Claim {
  const individual = INDIVIDUALS.includes(s.client)
  const deductions = (s.cut || []).map(([amount, reason]) => ({ amount, reason }))
  const approved = s.claimed - sum(deductions, d => d.amount)
  const toHospital = !!s.payee
  const at = (offset: number, time: string) => { const d = new Date(s.received + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + offset); return d.toISOString().slice(0, 10) + 'T' + time }
  const timeline = [ev('Received', at(0, '09:15'), CLAIMS_DEPT)]
  const decided = ['Approved', 'In payment', 'Paid'].includes(s.status)
  const by = s.partner === 'efu' ? 'Nadia Hashmi' : 'Imran Sheikh'
  if (s.status === 'Returned') timeline.push(ev('Returned', at(1, '14:30'), by, s.requirement))
  if (s.status === 'Bridge funding' || s.source === 'Bridge funding') timeline.push(ev('Sent for funding', at(1, '11:20'), by, s.bridgeRef))
  if (s.source === 'Bridge funding' && decided) timeline.push(ev('Selected', at(2, '12:00'), by, s.bridgeRef))
  if (decided) timeline.push(ev('Approved', at(2, '12:05'), by, s.source))
  if (s.status === 'In payment' || s.status === 'Paid') timeline.push(ev('Payment started', at(3, '10:00'), FINANCE))
  if (s.status === 'Paid') timeline.push(ev('Payment confirmed', at(5, '16:40'), FINANCE))
  if (s.status === 'Cancelled') timeline.push(ev('Cancelled', at(2, '10:10'), CLAIMS_DEPT, 'Withdrawn by the hospital'))
  if (s.status === 'Superseded') timeline.push(ev('Superseded', at(2, '10:10'), CLAIMS_DEPT, 'Replaced by a newer version'))
  return {
    no: s.no, partnerId: s.partner || 'jub', poolCode: s.pool || 'JUB-MAIN', type: toHospital ? 'Cashless' : 'Reimbursement',
    clientType: individual ? 'Individual' : 'Corporate', client: s.client, member: s.member,
    policy: individual ? 'IND-' + s.no.slice(-4) : s.client === COMPANY.short ? 'MZN-2026-0151-IPD' : s.client.startsWith('Indus') ? 'ITM-2026-0092' : s.client.startsWith('Sunrise') ? 'SRL-2026-0044' : 'GRP-2026-0301',
    payeeType: toHospital ? 'Hospital' : 'Member', payee: s.payee || s.member, claimed: s.claimed, deductions, approved,
    status: s.status, source: s.source, received: s.received, requirement: s.requirement, bridgeRef: s.bridgeRef, paymentFlag: s.flag,
    financeBlock: s.block, versions: s.versions || [], timeline,
    decidedBy: decided || s.status === 'Returned' ? by : undefined, decidedAt: decided || s.status === 'Returned' ? at(2, '12:05') : undefined,
    paidOn: s.status === 'Paid' ? at(5, '16:40').slice(0, 10) : undefined, paymentRef: s.status === 'Paid' ? 'PAY-' + (88000 + Number(s.no.slice(-4))) : undefined,
  }
}

const MZN = COMPANY.short, ITM = 'Indus Textile Mills', SRL = 'Sunrise Logistics'
const AKU = 'Aga Khan University Hospital', LNH = 'Liaquat National Hospital', SCH = 'South City Hospital'

export const claims: Claim[] = ([
  // Pending review
  { no: 'CC-90412', client: ITM, member: 'Asif Mahmood', payee: AKU, claimed: 1385000, cut: [[45000, 'Room upgrade above entitlement']], status: 'Pending review', received: '2026-11-27' },
  { no: 'CC-90409', client: ITM, member: 'Shazia Parveen', payee: LNH, claimed: 462000, cut: [[12000, 'Non-medical items']], status: 'Pending review', received: '2026-11-26' },
  { no: 'CC-90405', client: MZN, member: 'Omar Farooq', payee: LNH, claimed: 96000, status: 'Pending review', received: '2026-11-25' },
  { no: 'CC-90401', client: MZN, member: 'Hamza Ali', claimed: 18400, cut: [[1900, 'Vitamins not covered']], status: 'Pending review', received: '2026-11-25' },
  { no: 'CC-90398', client: SRL, member: 'Junaid Khalid', payee: SCH, claimed: 238000, status: 'Pending review', received: '2026-11-24' },
  { no: 'CC-90394', client: SRL, member: 'Mariam Zafar', claimed: 27600, status: 'Pending review', received: '2026-11-24', block: 'Payee account is not verified in the finance system' },
  { no: 'CC-90391', client: 'Kiran Baig', member: 'Kiran Baig', payee: AKU, claimed: 174500, cut: [[8500, 'Charges above contract tariff']], status: 'Pending review', received: '2026-11-23' },
  { no: 'CC-90386', client: ITM, member: 'Naveed Anjum', payee: AKU, claimed: 312000, status: 'Pending review', received: '2026-11-21' },
  { no: 'CC-90380', client: ITM, member: 'Rukhsana Bibi', claimed: 42300, cut: [[3100, 'Receipt not legible']], status: 'Pending review', received: '2026-11-20' },
  { no: 'CC-90377', client: SRL, member: 'Tahir Nawaz', payee: SCH, claimed: 128000, status: 'Pending review', received: '2026-11-19', pool: 'JUB-CORP' },
  { no: 'CC-90372', client: MZN, member: 'Zain Abbas', claimed: 36800, status: 'Pending review', received: '2026-11-18', pool: 'JUB-CORP' },
  // Pending approval (in a reviewer's proposal)
  { no: 'CC-90366', client: ITM, member: 'Farhan Saeed', payee: LNH, claimed: 154000, cut: [[4000, 'Non-medical items']], status: 'Pending approval', received: '2026-11-18' },
  { no: 'CC-90362', client: MZN, member: 'Nida Hussain', claimed: 22500, status: 'Pending approval', received: '2026-11-17' },
  // Bridge funding
  { no: 'CC-90341', client: ITM, member: 'Ghulam Rasool', payee: AKU, claimed: 890000, status: 'Bridge funding', received: '2026-11-13', bridgeRef: 'BRF-2611-07' },
  { no: 'CC-90338', client: ITM, member: 'Sadia Kanwal', payee: LNH, claimed: 415000, cut: [[15000, 'Room upgrade above entitlement']], status: 'Bridge funding', received: '2026-11-13', bridgeRef: 'BRF-2611-07' },
  { no: 'CC-90335', client: SRL, member: 'Arif Hussain', payee: SCH, claimed: 267000, status: 'Bridge funding', received: '2026-11-12', bridgeRef: 'BRF-2611-07' },
  { no: 'CC-90352', client: 'Waleed Akram', member: 'Waleed Akram', payee: AKU, claimed: 530000, status: 'Bridge funding', received: '2026-11-16', bridgeRef: 'BRF-2611-09' },
  { no: 'CC-90349', client: ITM, member: 'Bushra Naz', payee: LNH, claimed: 198000, status: 'Bridge funding', received: '2026-11-15', bridgeRef: 'BRF-2611-09' },
  // Approved
  { no: 'CC-90321', client: MZN, member: 'Ayesha Khan', payee: AKU, claimed: 148500, cut: [[6500, 'Non-medical items']], status: 'Approved', received: '2026-11-12', source: 'Pool' },
  { no: 'CC-90318', client: ITM, member: 'Kamran Shah', payee: LNH, claimed: 385000, status: 'Approved', received: '2026-11-11', source: 'Pool' },
  { no: 'CC-90309', client: SRL, member: 'Sana Gul', payee: SCH, claimed: 455000, status: 'Approved', received: '2026-11-09', source: 'Pool', pool: 'JUB-CORP' },
  { no: 'CC-90302', client: ITM, member: 'Yasir Ali', payee: AKU, claimed: 612000, status: 'Approved', received: '2026-11-08', source: 'Bridge funding', bridgeRef: 'BRF-2611-04' },
  // In payment
  { no: 'CC-90288', client: ITM, member: 'Mehreen Fatima', payee: LNH, claimed: 224000, cut: [[9000, 'Charges above contract tariff']], status: 'In payment', received: '2026-11-05', source: 'Pool' },
  { no: 'CC-90281', client: MZN, member: 'Ali Raza', claimed: 31500, status: 'In payment', received: '2026-11-04', source: 'Pool', flag: 'Payment on hold' },
  { no: 'CC-90274', client: SRL, member: 'Imtiaz Ahmed', payee: AKU, claimed: 342000, status: 'In payment', received: '2026-11-03', source: 'Bridge funding', bridgeRef: 'BRF-2611-04' },
  // Paid
  { no: 'CC-90231', client: ITM, member: 'Rabia Sultan', payee: AKU, claimed: 468000, cut: [[18000, 'Room upgrade above entitlement']], status: 'Paid', received: '2026-10-24', source: 'Bridge funding', bridgeRef: 'BRF-2610-02' },
  { no: 'CC-90219', client: ITM, member: 'Zubair Khan', payee: LNH, claimed: 287000, status: 'Paid', received: '2026-10-21', source: 'Bridge funding', bridgeRef: 'BRF-2610-02' },
  { no: 'CC-90204', client: MZN, member: 'Ayesha Khan', claimed: 13400, cut: [[600, 'Vitamins not covered']], status: 'Paid', received: '2026-10-18', source: 'Pool' },
  { no: 'CC-90196', client: SRL, member: 'Faisal Qayyum', payee: SCH, claimed: 164000, status: 'Paid', received: '2026-10-14', source: 'Pool' },
  { no: 'CC-90177', client: 'Kiran Baig', member: 'Kiran Baig', claimed: 54800, status: 'Paid', received: '2026-10-08', source: 'Pool' },
  // Returned and closed
  { no: 'CC-90255', client: ITM, member: 'Hassan Javed', payee: LNH, claimed: 203000, status: 'Returned', received: '2026-10-29', requirement: 'Discharge summary missing' },
  { no: 'CC-90248', client: SRL, member: 'Uzma Rani', claimed: 19800, status: 'Returned', received: '2026-10-27', requirement: 'Possible duplicate. Please confirm against the September submission.' },
  { no: 'CC-90168', client: ITM, member: 'Salman Akhtar', payee: AKU, claimed: 91000, status: 'Cancelled', received: '2026-10-05' },
  { no: 'CC-90152', client: MZN, member: 'Sana Iqbal', payee: LNH, claimed: 20400, status: 'Superseded', received: '2026-10-02' },
  // A second insurer, to show that users only ever see their own company
  { no: 'EF-30118', partner: 'efu', pool: 'EFU-MAIN', client: 'Harbour Foods', member: 'Danish Iqbal', payee: SCH, claimed: 188000, status: 'Pending review', received: '2026-11-25' },
  { no: 'EF-30111', partner: 'efu', pool: 'EFU-MAIN', client: 'Harbour Foods', member: 'Lubna Shah', claimed: 24600, status: 'Pending review', received: '2026-11-22' },
  { no: 'EF-30094', partner: 'efu', pool: 'EFU-MAIN', client: 'Harbour Foods', member: 'Rizwan Ali', payee: AKU, claimed: 342000, status: 'Paid', received: '2026-11-02', source: 'Pool' },
] as Seed[]).map(build)

// One returned claim already has an earlier version, to show version history.
claims.find(c => c.no === 'CC-90255')!.versions = [{ version: 1, claimed: 221000, approved: 221000, date: '2026-10-22', note: 'Replaced after the amount was corrected' }]

export const claimByNo = (no: string) => claims.find(c => c.no === no)
const claimsFor = (nos: string[]) => nos.map(n => claimByNo(n)!).filter(Boolean)
export const totalOf = (nos: string[]) => sum(claimsFor(nos), c => c.approved)

export const proposals: Proposal[] = [
  { ref: 'PRP-2611-14', partnerId: 'jub', decision: 'pool', claimNos: ['CC-90366', 'CC-90362'], total: totalOf(['CC-90366', 'CC-90362']), byEmail: 'reviewer@jubilee.example', byName: 'Saima Yousuf', at: '2026-11-27T15:12', reason: 'Documents complete and within tariff.', status: 'pending' },
  { ref: 'PRP-2611-11', partnerId: 'jub', decision: 'return', claimNos: ['CC-90248'], total: totalOf(['CC-90248']), byEmail: 'reviewer@jubilee.example', byName: 'Saima Yousuf', at: '2026-10-28T10:05', reason: 'Possible duplicate. Please confirm against the September submission.', status: 'approved', closedBy: 'Imran Sheikh' },
  { ref: 'PRP-2611-08', partnerId: 'jub', decision: 'bridge', claimNos: ['CC-90321'], total: totalOf(['CC-90321']), byEmail: 'reviewer@jubilee.example', byName: 'Saima Yousuf', at: '2026-11-12T13:40', reason: 'Pool looked tight for this week.', status: 'rejected', closedBy: 'Imran Sheikh', rejectReason: 'The main pool can cover this claim.' },
]
claims.filter(c => c.status === 'Pending approval').forEach(c => c.timeline.push(ev('Proposed', '2026-11-27T15:12', 'Saima Yousuf', 'PRP-2611-14')))

const hist = (event: string, at: string, by: string, amount?: number, note?: string) => ({ event, at, by, amount, note })
export const bridges: Bridge[] = [
  { ref: 'BRF-2611-09', partnerId: 'jub', poolCode: 'JUB-MAIN', at: '2026-11-17T09:30', reason: 'Two large admissions exceed the free balance in the main pool.', claimNos: ['CC-90352', 'CC-90349'], requested: 728000, selected: 0, status: 'Awaiting finance head', history: [hist('Requested', '2026-11-17T09:30', 'Imran Sheikh', 728000)] },
  { ref: 'BRF-2611-07', partnerId: 'jub', poolCode: 'JUB-MAIN', at: '2026-11-14T11:20', reason: 'Pool top-up expected next month; hospitals are waiting.', claimNos: ['CC-90341', 'CC-90338', 'CC-90335'], requested: 1557000, selected: 0, status: 'Awaiting selection', financeNote: 'Approved. Please fund the oldest admissions first.', history: [hist('Requested', '2026-11-14T11:20', 'Imran Sheikh', 1557000), hist('Approved', '2026-11-20T17:02', 'Finance head', 1557000, 'Please fund the oldest admissions first.')] },
  { ref: 'BRF-2611-04', partnerId: 'jub', poolCode: 'JUB-MAIN', at: '2026-11-09T11:20', reason: 'Month-end claims exceeded the free balance.', claimNos: ['CC-90302', 'CC-90274'], requested: 954000, selected: 954000, status: 'Closed', financeNote: 'Approved.', history: [hist('Requested', '2026-11-09T11:20', 'Imran Sheikh', 954000), hist('Approved', '2026-11-09T16:00', 'Finance head', 954000), hist('Selected', '2026-11-10T09:45', 'Imran Sheikh', 954000), hist('Closed', '2026-11-10T09:45', 'Imran Sheikh')] },
  { ref: 'BRF-2610-02', partnerId: 'jub', poolCode: 'JUB-MAIN', at: '2026-10-25T10:05', reason: 'Admissions for Indus Textile Mills above the free balance.', claimNos: ['CC-90231', 'CC-90219'], requested: 737000, selected: 737000, status: 'Closed', financeNote: 'Approved.', history: [hist('Requested', '2026-10-25T10:05', 'Imran Sheikh', 737000), hist('Approved', '2026-10-25T15:30', 'Finance head', 737000), hist('Selected', '2026-10-26T12:00', 'Imran Sheikh', 737000), hist('Closed', '2026-10-26T12:00', 'Imran Sheikh')] },
  { ref: 'BRF-2610-01', partnerId: 'jub', poolCode: 'JUB-CORP', at: '2026-10-06T14:10', reason: 'Corporate pool short for one admission.', claimNos: [], requested: 182000, selected: 0, status: 'Not approved', financeNote: 'The pool has enough cover after this week’s top-up.', history: [hist('Requested', '2026-10-06T14:10', 'Imran Sheikh', 182000), hist('Rejected', '2026-10-07T09:20', 'Finance head', 182000, 'The pool has enough cover after this week’s top-up.')] },
]
export const bridgeByRef = (ref: string) => bridges.find(b => b.ref === ref)

/* ---------- Derived figures ---------- */
export function poolStats(partnerId: string, pool: Pool) {
  const mine = claims.filter(c => c.partnerId === partnerId && c.poolCode === pool.code)
  const promised = sum(mine.filter(c => c.source === 'Pool' && (c.status === 'Approved' || c.status === 'In payment')), c => c.approved)
  const owed = sum(mine.filter(c => c.source === 'Bridge funding' && c.status === 'Paid'), c => c.approved)
  const free = pool.balance - promised
  const health: 'Healthy' | 'Running low' | 'Overdrawn' = free < 0 ? 'Overdrawn' : free < pool.balance * 0.2 ? 'Running low' : 'Healthy'
  return { balance: pool.balance, promised, owed, free, health }
}
export function bridgeOwed(b: Bridge) {
  return sum(claimsFor(b.claimNos).filter(c => c.source === 'Bridge funding' && c.bridgeRef === b.ref && c.status === 'Paid'), c => c.approved)
}
/** Returns a message when any pool cannot cover its share of these claims. */
export function poolShortfall(partnerId: string, nos: string[]) {
  const picked = claimsFor(nos)
  for (const pool of partnerById(partnerId)!.pools) {
    const need = sum(picked.filter(c => c.poolCode === pool.code), c => c.approved)
    const { free } = poolStats(partnerId, pool)
    if (need > free) return `${pool.name} has ${pkr(Math.max(free, 0))} free for new approvals, but these claims need ${pkr(need)}.`
  }
  return ''
}

/* ---------- Actions. Each one re-checks state, so repeating it has no extra effect. ---------- */
export type Outcome = { error?: string; ref?: string; done: string[]; notAccepted: { no: string; reason: string }[] }
const fail = (error: string): Outcome => ({ error, done: [], notAccepted: [] })
const log = (c: Claim, event: string, by: string, note?: string) => c.timeline.push(ev(event, isoNow(), by, note))
const nextRef = (prefix: string, list: { ref: string }[]) => `${prefix}-2611-${String(Math.max(0, ...list.map(x => Number(x.ref.slice(-2)))) + 1).padStart(2, '0')}`

function backToReview(c: Claim) {
  c.status = 'Pending review'
  c.source = undefined
  c.bridgeRef = undefined
  c.decidedBy = undefined
  c.decidedAt = undefined
}

/** Carries out a decision on claims that are waiting for review. */
function execute(partnerId: string, nos: string[], decision: Decision, reason: string, by: string): Outcome {
  const picked = claimsFor(nos)
  const stamp = (c: Claim) => { c.decidedBy = by; c.decidedAt = isoNow() }
  if (decision === 'return') {
    picked.forEach(c => { c.status = 'Returned'; c.requirement = reason; stamp(c); log(c, 'Returned', by, reason) })
    return { done: nos, notAccepted: [] }
  }
  if (decision === 'bridge') {
    const ref = nextRef('BRF', bridges)
    const total = sum(picked, c => c.approved)
    picked.forEach(c => { c.status = 'Bridge funding'; c.bridgeRef = ref; log(c, 'Sent for funding', by, ref) })
    bridges.unshift({ ref, partnerId, poolCode: picked[0].poolCode, at: isoNow(), reason, claimNos: nos, requested: total, selected: 0, status: 'Awaiting finance head', history: [{ event: 'Requested', at: isoNow(), by, amount: total, note: reason }] })
    return { ref, done: nos, notAccepted: [] }
  }
  const short = poolShortfall(partnerId, nos)
  if (short) return fail(short)
  const out: Outcome = { done: [], notAccepted: [] }
  picked.forEach(c => {
    if (c.financeBlock) { out.notAccepted.push({ no: c.no, reason: c.financeBlock }); return }
    c.status = 'Approved'; c.source = 'Pool'; stamp(c); log(c, 'Approved', by, 'Pool'); out.done.push(c.no)
  })
  return out
}

export function review(user: User, nos: string[], decision: Decision, reason: string): Outcome {
  const role = roleOf(user)
  if (role !== 'admin' && role !== 'reviewer') return fail('Your role cannot decide on claims.')
  const picked = claimsFor(nos)
  if (!nos.length || picked.some(c => c.partnerId !== user.partnerId || c.status !== 'Pending review')) return fail('These claims are no longer waiting for review.')
  const text = reason.trim()
  if (text.length < MIN_LENGTH[decision]) return fail(`Please write at least ${MIN_LENGTH[decision]} characters.`)
  if (decision === 'pool') { const short = poolShortfall(user.partnerId!, nos); if (short) return fail(short) }
  if (role === 'admin') { const out = execute(user.partnerId!, nos, decision, text, user.name); commit(); return out }
  const ref = nextRef('PRP', proposals)
  proposals.unshift({ ref, partnerId: user.partnerId!, decision, claimNos: nos, total: sum(picked, c => c.approved), byEmail: user.email, byName: user.name, at: isoNow(), reason: text, status: 'pending' })
  picked.forEach(c => { c.status = 'Pending approval'; log(c, 'Proposed', user.name, ref) })
  commit()
  return { ref, done: nos, notAccepted: [] }
}

export function approveProposal(user: User, p: Proposal): Outcome {
  if (p.status !== 'pending') return fail('This proposal is already closed.')
  if (roleOf(user) !== 'admin' || p.byEmail === user.email) return fail('Only a partner admin who did not make the proposal can approve it.')
  if (p.decision === 'pool') { const short = poolShortfall(p.partnerId, p.claimNos); if (short) return fail(short) }
  claimsFor(p.claimNos).forEach(backToReview)
  const out = execute(p.partnerId, p.claimNos, p.decision, p.reason, user.name)
  p.status = 'approved'; p.closedBy = user.name
  commit()
  return out
}

export function closeProposal(user: User, p: Proposal, how: 'rejected' | 'withdrawn', reason = ''): Outcome {
  if (p.status !== 'pending') return fail('This proposal is already closed.')
  if (how === 'withdrawn' && p.byEmail !== user.email) return fail('Only the person who made a proposal can withdraw it.')
  if (how === 'rejected' && (roleOf(user) !== 'admin' || p.byEmail === user.email)) return fail('Only a partner admin who did not make the proposal can reject it.')
  if (how === 'rejected' && reason.trim().length < REJECT_MIN) return fail(`Please write at least ${REJECT_MIN} characters.`)
  p.status = how; p.closedBy = user.name; p.rejectReason = how === 'rejected' ? reason.trim() : undefined
  claimsFor(p.claimNos).forEach(c => { backToReview(c); log(c, how === 'rejected' ? 'Proposal rejected' : 'Proposal withdrawn', user.name, p.rejectReason) })
  commit()
  return { done: p.claimNos, notAccepted: [] }
}

export function selectForFunding(user: User, b: Bridge, nos: string[]): Outcome {
  if (roleOf(user) !== 'admin' || b.status !== 'Awaiting selection') return fail('Selection is not open for this request.')
  if (!nos.length) return fail('Select at least one claim.')
  const picked = claimsFor(b.claimNos)
  b.selected = sum(picked.filter(c => nos.includes(c.no)), c => c.approved)
  picked.forEach(c => {
    if (nos.includes(c.no)) {
      c.status = 'Approved'; c.source = 'Bridge funding'; c.decidedBy = user.name; c.decidedAt = isoNow()
      log(c, 'Selected', user.name, b.ref); log(c, 'Approved', user.name, 'Bridge funding')
    } else { backToReview(c); log(c, 'Released', user.name, 'Not selected for funding') }
  })
  b.history.push({ event: 'Selected', at: isoNow(), by: user.name, amount: b.selected, note: `${nos.length} of ${picked.length} claims` })
  const released = sum(picked.filter(c => !nos.includes(c.no)), c => c.approved)
  if (released) b.history.push({ event: 'Released', at: isoNow(), by: user.name, amount: released })
  b.history.push({ event: 'Closed', at: isoNow(), by: user.name })
  b.status = 'Closed'
  b.claimNos = nos
  commit()
  return { done: nos, notAccepted: [] }
}

export const canTakeOff = (b: Bridge, c: Claim) => c.bridgeRef === b.ref && (c.status === 'Bridge funding' || c.status === 'Approved')

export function takeOff(user: User, b: Bridge, no: string): Outcome {
  const c = claimByNo(no)
  if (roleOf(user) !== 'admin' || !c || !canTakeOff(b, c)) return fail('This claim can no longer be taken off the request.')
  const amount = c.approved
  if (c.status === 'Approved') b.selected = Math.max(0, b.selected - amount)
  backToReview(c)
  log(c, 'Released', user.name, `Taken off ${b.ref}`)
  b.claimNos = b.claimNos.filter(n => n !== no)
  b.history.push({ event: 'Released', at: isoNow(), by: user.name, amount, note: no })
  if (!b.claimNos.length && b.status !== 'Closed') { b.status = 'Closed'; b.history.push({ event: 'Closed', at: isoNow(), by: user.name }) }
  commit()
  return { done: [no], notAccepted: [] }
}

/* ---------- Demo controls standing in for the finance system and claims department ---------- */
export function financeHeadDecides(b: Bridge, approve: boolean) {
  if (b.status !== 'Awaiting finance head') return
  const note = approve ? 'Approved.' : 'Please use the pool for these claims.'
  b.financeNote = note
  b.status = approve ? 'Awaiting selection' : 'Not approved'
  b.history.push({ event: approve ? 'Approved' : 'Rejected', at: isoNow(), by: 'Finance head', amount: b.requested, note })
  if (!approve) claimsFor(b.claimNos).forEach(c => { backToReview(c); log(c, 'Released', 'Finance head', 'Bridge funding not approved') })
  commit()
}

export function advancePayment(c: Claim) {
  if (c.status === 'Approved') { c.status = 'In payment'; log(c, 'Payment started', FINANCE) }
  else if (c.status === 'In payment') {
    c.status = 'Paid'; c.paymentFlag = undefined; c.paidOn = isoToday(); c.paymentRef = 'PAY-' + (88000 + Number(c.no.slice(-4)))
    log(c, 'Payment confirmed', FINANCE, c.paymentRef)
    if (c.source === 'Pool') { const pool = partnerById(c.partnerId)!.pools.find(p => p.code === c.poolCode)!; pool.balance -= c.approved }
    settleMemberSubmission(c)
  }
  commit()
}

/** A paid member claim moves from "Submitted" to "Processed" in the Member and HR portals. */
function settleMemberSubmission(c: Claim) {
  const i = submissions.findIndex(s => s.ref === c.submissionRef)
  if (i < 0) return
  const s = submissions[i]
  const policy = policyById(s.policyId)
  submissions.splice(i, 1)
  processed.unshift({
    no: c.no, policyId: s.policyId, personId: policy.people[0].id, date: s.date.slice(0, 10), service: policy.benefit, status: 'Paid',
    claimed: c.claimed, payable: c.approved, paid: c.approved, provider: 'Non-panel provider', panel: false, from: s.date.slice(0, 10), to: s.date.slice(0, 10),
  })
}

/** Member submissions the claims department has not yet sent to the insurer. */
export const awaitingClaimsDept = () => submissions.filter(s => s.claimant === member.name && !claims.some(c => c.submissionRef === s.ref))

export function receiveFromClaimsDept() {
  const incoming = awaitingClaimsDept()
  incoming.forEach(s => {
    claims.unshift({
      no: 'CC-' + (90413 + claims.filter(c => c.submissionRef).length), partnerId: 'jub', poolCode: 'JUB-MAIN', type: 'Reimbursement', clientType: 'Corporate',
      client: COMPANY.short, member: s.claimant, policy: policyById(s.policyId).no, payeeType: 'Member', payee: s.claimant,
      claimed: s.amount, deductions: [], approved: s.amount, status: 'Pending review', received: isoToday(), versions: [], submissionRef: s.ref,
      timeline: [ev('Received', isoNow(), CLAIMS_DEPT, `Member reference ${s.ref}`)],
    })
  })
  commit()
  return incoming.length
}

/** The claims department answers a returned claim with a corrected version. */
export function receiveCorrection(c: Claim) {
  if (c.status !== 'Returned') return
  const version = c.versions.length + 1
  c.versions.push({ version, claimed: c.claimed, approved: c.approved, date: c.received, note: `Returned: ${c.requirement}` })
  log(c, 'Superseded', CLAIMS_DEPT, `Version ${version} replaced`)
  log(c, 'Received', CLAIMS_DEPT, `Corrected version ${version + 1}`)
  c.received = isoToday()
  c.requirement = undefined
  backToReview(c)
  commit()
}

/* ---------- Portal administration ---------- */
export function syncFromFinance() {
  const jub = partnerById('jub')!
  if (jub.pools.some(p => p.code === 'JUB-SME')) return false
  jub.pools.push({ code: 'JUB-SME', name: 'SME pool', balance: 750000 })
  commit()
  return true
}
