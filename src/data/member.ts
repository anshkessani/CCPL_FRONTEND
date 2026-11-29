import { COMPANY, INSURER, type ClaimStatus } from './common'

export const memberUser = { username: 'ayesha.khan', password: 'Care@1234' }

export const member = {
  name: 'Ayesha Khan', employer: COMPANY.name, insurer: INSURER, cnic: '42101-1234567-4',
  email: 'ayesha.khan@meezantech.example', phone: '+92 300 5550142', dob: '1991-03-14', gender: 'Female', age: 35,
  location: 'Karachi', employeeId: 'E-1001', memberCode: 'MC-1001', bank: 'Meezan Bank, account ending 4417',
}

export type Person = { id: string; name: string; relation: string; gender: 'Female' | 'Male'; dob: string; age: number; healthCode: string; limit?: number }
export type Policy = {
  id: string; no: string; type: 'Outpatient' | 'Hospitalisation' | 'Parents Hospitalisation'
  plan: string; planCode: string; documentNo: string; cardNo: string; effective: string; expiry: string
  /** True when the whole family draws on one limit. */
  shared: boolean; familyLimit?: number; benefit: string
  /** null means the benefit is not part of the policy and shows as NIL. */
  cover: { hospital: number | null; room: number | null; opd: number | null; normalDelivery: 'Yes' | 'No' | null; cesarean: 'Yes' | 'No' | null }
  people: Person[]
}

const self = (healthCode: string, limit?: number): Person => ({ id: 'ayesha', name: member.name, relation: 'Self', gender: 'Female', dob: member.dob, age: 35, healthCode, limit })
const spouse = (healthCode: string, limit?: number): Person => ({ id: 'bilal', name: 'Bilal Khan', relation: 'Spouse', gender: 'Male', dob: '1992-07-02', age: 34, healthCode, limit })
const daughter = (healthCode: string, limit?: number): Person => ({ id: 'zara', name: 'Zara Khan', relation: 'Daughter', gender: 'Female', dob: '2020-01-19', age: 6, healthCode, limit })
const year = { effective: '2026-01-01', expiry: '2026-12-31' }

export const policies: Policy[] = [
  {
    id: 'opd', no: 'MZN-2026-0150-OPD', type: 'Outpatient', plan: 'Plan B, Family', planCode: 'B-OPD', documentNo: 'DOC-26-11801', cardNo: 'CC-2026-048213', ...year,
    shared: true, familyLimit: 150000, benefit: 'OPD Pool', cover: { hospital: null, room: null, opd: 150000, normalDelivery: null, cesarean: null },
    people: [self('H1-048213-00'), spouse('H1-048213-01'), daughter('H1-048213-02')],
  },
  {
    id: 'ipd', no: 'MZN-2026-0151-IPD', type: 'Hospitalisation', plan: 'Plan B, Family', planCode: 'B-IPD', documentNo: 'DOC-26-11802', cardNo: 'CC-2026-048214', ...year,
    shared: false, benefit: 'Hospitalization Benefit', cover: { hospital: 500000, room: 12000, opd: null, normalDelivery: 'Yes', cesarean: 'Yes' },
    people: [self('H2-048214-00', 500000), spouse('H2-048214-01', 500000), daughter('H2-048214-02', 300000)],
  },
  {
    id: 'par', no: 'MZN-2026-0152-PAR', type: 'Parents Hospitalisation', plan: 'Parents Plan', planCode: 'P-IPD', documentNo: 'DOC-26-11803', cardNo: 'CC-2026-048215', ...year,
    shared: true, familyLimit: 400000, benefit: 'Hospitalization Benefit', cover: { hospital: 400000, room: 10000, opd: null, normalDelivery: 'No', cesarean: 'No' },
    people: [
      { id: 'nasreen', name: 'Nasreen Ahmed', relation: 'Mother', gender: 'Female', dob: '1964-05-08', age: 62, healthCode: 'H3-048215-01' },
      { id: 'tariq', name: 'Tariq Ahmed', relation: 'Father', gender: 'Male', dob: '1960-02-23', age: 66, healthCode: 'H3-048215-02' },
    ],
  },
]
export const policyById = (id: string) => policies.find(p => p.id === id) || policies[0]
export const policyLabel = (p: Policy) => `${p.no} · ${p.type}`
export const personIn = (p: Policy, id: string) => p.people.find(x => x.id === id)

export type ProcessedClaim = {
  no: string; policyId: string; personId: string; date: string; service: string; status: ClaimStatus
  claimed: number; payable: number; paid: number; provider: string; panel: boolean; from: string; to: string
}
type Seed = [string, string, string, string, number, number, ClaimStatus, string, boolean]
const SERVICE: Record<string, string> = { opd: 'OPD Pool', ipd: 'Hospitalization Benefit', par: 'Major Medical Care' }
const row = ([no, policyId, personId, date, claimed, payable, status, provider, panel]: Seed): ProcessedClaim => ({
  no, policyId, personId, date, claimed, payable, status, provider, panel,
  paid: status === 'Paid' ? payable : 0, service: SERVICE[policyId], from: date, to: date,
})

export const processed: ProcessedClaim[] = ([
  ['CLM-7731', 'ipd', 'ayesha', '2026-11-12', 148500, 142000, 'Paid', 'Aga Khan University Hospital', true],
  ['CLM-7718', 'opd', 'zara', '2026-11-08', 4800, 4800, 'Valid Claim', 'City Dental Care', false],
  ['CLM-7655', 'opd', 'ayesha', '2026-10-21', 5200, 5200, 'Paid', 'Chughtai Lab, DHA', true],
  ['CLM-7610', 'opd', 'bilal', '2026-10-05', 13400, 12800, 'Paid', 'Al-Shifa Clinic', false],
  ['CLM-7544', 'par', 'tariq', '2026-09-14', 46000, 42000, 'Paid', 'South City Hospital', true],
  ['CLM-7519', 'opd', 'ayesha', '2026-09-02', 7600, 0, 'Rejected Claim', 'City Dental Care', false],
  ['CLM-7468', 'par', 'nasreen', '2026-08-11', 68500, 64000, 'Paid', 'Liaquat National Hospital', true],
  ['CLM-7421', 'opd', 'zara', '2026-08-03', 8900, 8700, 'Paid', 'Al-Shifa Clinic', false],
  ['CLM-7376', 'opd', 'ayesha', '2026-07-17', 16800, 16200, 'Paid', 'Aga Khan University Hospital', true],
  ['CLM-7302', 'ipd', 'bilal', '2026-06-09', 51000, 48000, 'Paid', 'Liaquat National Hospital', true],
  ['CLM-7288', 'opd', 'bilal', '2026-06-01', 9800, 9400, 'Paid', 'Chughtai Lab, DHA', true],
  ['CLM-7210', 'par', 'nasreen', '2026-05-18', 99000, 96000, 'Paid', 'Aga Khan University Hospital', true],
  ['CLM-7164', 'opd', 'ayesha', '2026-04-22', 11900, 11500, 'Paid', 'Al-Shifa Clinic', false],
  ['CLM-7103', 'ipd', 'ayesha', '2026-03-16', 41200, 38000, 'Paid', 'South City Hospital', true],
  ['CLM-7081', 'opd', 'zara', '2026-03-04', 8600, 8300, 'Paid', 'Chughtai Lab, DHA', true],
  ['CLM-7036', 'opd', 'bilal', '2026-02-12', 9100, 8800, 'Paid', 'Al-Shifa Clinic', false],
  ['CLM-6994', 'opd', 'ayesha', '2026-01-20', 14600, 14100, 'Paid', 'Aga Khan University Hospital', true],
  ['CLM-6981', 'par', 'tariq', '2026-01-09', 22000, 0, 'Rejected Claim', 'City Dental Care', false],
] as Seed[]).map(row)

export type DocType = 'Invoice' | 'Medical Report' | 'Lab Report' | 'Prescription'
export const DOC_TYPES: DocType[] = ['Invoice', 'Medical Report', 'Lab Report', 'Prescription']
/** url is set for files attached in this session. */
export type ClaimDoc = { type: DocType; name: string; url?: string }
export type Submission = { ref: string; policyId: string; claimant: string; employeeId: string; cnic: string; date: string; amount: number; docs: ClaimDoc[] }

const mine = { claimant: member.name, employeeId: member.employeeId, cnic: member.cnic }
export const submissions: Submission[] = [
  { ref: 'SUB-26-0431', policyId: 'par', ...mine, date: '2026-11-24T10:42', amount: 12600, docs: [{ type: 'Invoice', name: 'pharmacy-invoice.pdf' }, { type: 'Prescription', name: 'prescription.jpg' }] },
  { ref: 'SUB-26-0412', policyId: 'opd', ...mine, date: '2026-11-03T16:05', amount: 8400, docs: [{ type: 'Invoice', name: 'clinic-bill.pdf' }, { type: 'Medical Report', name: 'consultation-notes.pdf' }, { type: 'Lab Report', name: 'blood-test.pdf' }] },
  { ref: 'SUB-26-0427', policyId: 'opd', claimant: 'Hamza Ali', employeeId: 'E-1002', cnic: '42201-7654321-5', date: '2026-11-19T09:18', amount: 6350, docs: [{ type: 'Invoice', name: 'invoice-1192.pdf' }, { type: 'Prescription', name: 'rx.pdf' }] },
  { ref: 'SUB-26-0419', policyId: 'ipd', claimant: 'Omar Farooq', employeeId: 'E-1004', cnic: '42301-2468135-7', date: '2026-11-11T13:50', amount: 54200, docs: [{ type: 'Invoice', name: 'hospital-bill.pdf' }, { type: 'Medical Report', name: 'discharge-summary.pdf' }] },
  { ref: 'SUB-26-0403', policyId: 'opd', claimant: 'Fatima Noor', employeeId: 'E-1007', cnic: '42101-9988776-2', date: '2026-10-28T11:26', amount: 3980, docs: [{ type: 'Invoice', name: 'lab-invoice.pdf' }, { type: 'Lab Report', name: 'cbc-report.pdf' }] },
]

/* Figures derived from the claims above. */
export const usedBy = (policyId: string, personId?: string) =>
  processed.filter(c => c.policyId === policyId && (!personId || c.personId === personId)).reduce((a, c) => a + c.paid, 0)
export const limitOf = (p: Policy) => (p.shared ? p.familyLimit! : p.people.reduce((a, x) => a + (x.limit || 0), 0))
export const nextSubmissionRef = () => 'SUB-26-' + String(Math.max(...submissions.map(s => Number(s.ref.slice(-4)))) + 1).padStart(4, '0')
