import { seeded, day, type ClaimStatus } from './common'
import { commit } from '../lib/store'
import { isoNow, isoToday } from '../lib/format'

export const providerUser = { username: 'liaquat.desk', password: 'Provider@1234', name: 'Farah Naz' }
export const provider = { name: 'Liaquat National Hospital', city: 'Karachi', code: 'PRV-0142', address: 'National Stadium Road, Karachi 74800', phone: '+92 21 3441 2442' }

export const DIAGNOSES = ['Outpatient treatment', 'Dental treatment', 'Medical emergency', 'Acute appendicitis', 'Dengue fever', 'Renal colic', 'Acute gastroenteritis', 'Pneumonia', 'Fracture of forearm', 'Maternity care']
export const PROVIDER_SERVICES = ['Outpatient Benefits', 'Dental Cover', 'Medical Emergency', 'Hospitalization Benefit', 'Maternity']
const SERVICE_FOR: Record<string, string> = { 'Outpatient treatment': 'Outpatient Benefits', 'Dental treatment': 'Dental Cover', 'Medical emergency': 'Medical Emergency', 'Maternity care': 'Maternity' }

export type PatientRecord = {
  nationalId: string; employee: string; employeeId: string; phone: string
  /** A person can hold several health cards, one per policy. */
  cards: { cardNo: string; policyNo: string; policy: string; people: { name: string; relation: string }[] }[]
}
const family = (...p: [string, string][]) => p.map(([name, relation]) => ({ name, relation }))
export const patients: PatientRecord[] = [
  {
    nationalId: '42101-1234567-4', employee: 'Ayesha Khan', employeeId: 'E-1001', phone: '+92 300 5550142', cards: [
      { cardNo: 'CC-2026-048213', policyNo: 'MZN-2026-0150-OPD', policy: 'Outpatient', people: family(['Ayesha Khan', 'Self'], ['Bilal Khan', 'Spouse'], ['Zara Khan', 'Daughter']) },
      { cardNo: 'CC-2026-048214', policyNo: 'MZN-2026-0151-IPD', policy: 'Hospitalisation', people: family(['Ayesha Khan', 'Self'], ['Bilal Khan', 'Spouse'], ['Zara Khan', 'Daughter']) },
      { cardNo: 'CC-2026-048215', policyNo: 'MZN-2026-0152-PAR', policy: 'Parents Hospitalisation', people: family(['Nasreen Ahmed', 'Mother'], ['Tariq Ahmed', 'Father']) },
    ],
  },
  { nationalId: '42201-7654321-5', employee: 'Hamza Ali', employeeId: 'E-1002', phone: '+92 321 5550188', cards: [{ cardNo: 'CC-2026-051102', policyNo: 'MZN-2026-0151-IPD', policy: 'Hospitalisation', people: family(['Hamza Ali', 'Self']) }] },
  { nationalId: '42301-1357924-6', employee: 'Sana Iqbal', employeeId: 'E-1003', phone: '+92 333 5550117', cards: [{ cardNo: 'CC-2026-051233', policyNo: 'MZN-2026-0151-IPD', policy: 'Hospitalisation', people: family(['Sana Iqbal', 'Self'], ['Faraz Iqbal', 'Spouse']) }] },
  { nationalId: '42301-2468135-7', employee: 'Omar Farooq', employeeId: 'E-1004', phone: '+92 345 5550164', cards: [{ cardNo: 'CC-2026-051349', policyNo: 'MZN-2026-0151-IPD', policy: 'Hospitalisation', people: family(['Omar Farooq', 'Self'], ['Amna Farooq', 'Spouse'], ['Rayan Farooq', 'Son'], ['Hania Farooq', 'Daughter']) }] },
]
export const findPatient = (by: 'nid' | 'card', value: string) => {
  const v = value.trim().toUpperCase()
  return patients.find(p => (by === 'nid' ? p.nationalId === v : p.cards.some(c => c.cardNo === v)))
}

export type ProviderClaim = {
  no: string; insured: string; insuredId: string; nationalId: string; cardNo: string; policyNo: string
  patient: string; relation: string; diagnosis: string; service: string
  from: string; to: string; received: string; status: ClaimStatus
  amount: number; paid: number; paidDate?: string
  /** Question from the claims department on requirement claims. */
  query?: string; reply?: string
}

/** Outpatient-style visits take a day; admissions end shortly before the claim arrives. */
const daysBefore = (iso: string, n: number) => new Date(Date.parse(iso + 'T00:00:00Z') - n * 864e5).toISOString().slice(0, 10)

function claim(no: string, rec: PatientRecord, person: number, diagnosis: string, received: string, status: ClaimStatus, amount: number, query?: string): ProviderClaim {
  const card = rec.cards.find(c => c.policy === 'Hospitalisation') || rec.cards[0]
  const who = card.people[person % card.people.length]
  const paidDate = status === 'Paid' ? received.slice(0, 8) + String(Math.min(28, Number(received.slice(8)) + 4)).padStart(2, '0') : undefined
  return {
    no, insured: rec.employee, insuredId: rec.employeeId, nationalId: rec.nationalId, cardNo: card.cardNo, policyNo: card.policyNo,
    patient: who.name, relation: who.relation, diagnosis, service: SERVICE_FOR[diagnosis] || 'Hospitalization Benefit',
    from: SERVICE_FOR[diagnosis] ? received : daysBefore(received, 3), to: SERVICE_FOR[diagnosis] ? received : daysBefore(received, 1), received, status, amount, paid: status === 'Paid' ? amount : 0, paidDate, query,
  }
}

function history(): ProviderClaim[] {
  const r = seeded(142)
  const out: ProviderClaim[] = []
  // Twelve months ending November 2026.
  for (let i = 0; i < 12; i++) {
    const month = i === 0 ? 12 : i
    const yr = i === 0 ? 2025 : 2026
    const count = r.int(4, 8)
    for (let n = 0; n < count; n++) {
      const diagnosis = r.pick(DIAGNOSES)
      const small = diagnosis === 'Outpatient treatment' || diagnosis === 'Dental treatment'
      const roll = r.int(1, 100)
      const status: ClaimStatus = i < 9
        ? roll <= 91 ? 'Paid' : 'Rejected Claim'
        : roll <= 48 ? 'Paid' : roll <= 76 ? 'Valid Claim' : roll <= 84 ? 'Requirement' : roll <= 93 ? 'Pre-Authorization' : 'Rejected Claim'
      out.push(claim(`CLM-${6100 + out.length * 11}`, r.pick(patients), r.int(0, 3), diagnosis, day(yr, month, r.int(1, 23)), status,
        small ? r.int(25, 110) * 100 : r.int(18, 190) * 1000,
        status === 'Requirement' ? 'Please attach the itemised bill and the doctor’s admission note.' : undefined))
    }
  }
  return out
}

export const providerClaims: ProviderClaim[] = [
  claim('CLM-7725', patients[3], 0, 'Fracture of forearm', '2026-11-25', 'Valid Claim', 96000),
  claim('CLM-7712', patients[2], 0, 'Renal colic', '2026-11-22', 'Requirement', 18900, 'Please attach the ultrasound report and the doctor’s admission note.'),
  claim('CLM-7690', patients[1], 0, 'Dengue fever', '2026-11-14', 'Paid', 64500),
  claim('CLM-7676', patients[0], 1, 'Medical emergency', '2026-11-10', 'Valid Claim', 23400),
  claim('CLM-7708', patients[2], 0, 'Medical emergency', '2026-11-26', 'Pre-Authorization', 38000),
  claim('CLM-7698', patients[0], 1, 'Acute appendicitis', '2026-11-24', 'Pre-Authorization', 210000),
  claim('CLM-7641', patients[3], 0, 'Fracture of forearm', '2026-11-19', 'Rejected Claim', 320000),
  claim('CLM-7588', patients[1], 0, 'Dengue fever', '2026-10-30', 'Paid', 52000),
  ...history(),
].sort((a, b) => b.received.localeCompare(a.received))

export type Approval = { id: string; claimNo: string; employee: string; patient: string; cardNo: string; nationalId: string; diagnosis: string; createdAt: string; contact: string }
export const approvals: Approval[] = [
  { id: 'PA-2214', claimNo: 'CLM-7708', employee: 'Sana Iqbal', patient: 'Sana Iqbal', cardNo: 'CC-2026-051233', nationalId: '42301-1357924-6', diagnosis: 'Medical emergency', createdAt: '2026-11-26T14:20', contact: '+92 333 5550117' },
  { id: 'PA-2210', claimNo: 'CLM-7698', employee: 'Ayesha Khan', patient: 'Bilal Khan', cardNo: 'CC-2026-048214', nationalId: '42101-1234567-4', diagnosis: 'Acute appendicitis', createdAt: '2026-11-24T09:05', contact: '+92 300 5550142' },
  { id: 'PA-2199', claimNo: 'CLM-7641', employee: 'Omar Farooq', patient: 'Omar Farooq', cardNo: 'CC-2026-051349', nationalId: '42301-2468135-7', diagnosis: 'Fracture of forearm', createdAt: '2026-11-19T17:48', contact: '+92 345 5550164' },
  { id: 'PA-2184', claimNo: 'CLM-7588', employee: 'Hamza Ali', patient: 'Hamza Ali', cardNo: 'CC-2026-051102', nationalId: '42201-7654321-5', diagnosis: 'Dengue fever', createdAt: '2026-10-30T11:12', contact: '+92 321 5550188' },
]

export type Bill = { id: string; claimNo: string; amount: number; patient: string; by: string; on: string; status: 'Paid' | 'Under process'; nationalId: string; cardNo: string; diagnosis: string }
const billFor = (c: ProviderClaim, i: number): Bill => ({
  id: 'BILL-' + (900 + i), claimNo: c.no, amount: c.amount, patient: c.patient, by: providerUser.name, on: c.received,
  status: c.status === 'Paid' ? 'Paid' : 'Under process', nationalId: c.nationalId, cardNo: c.cardNo, diagnosis: c.diagnosis,
})
export const bills: Bill[] = providerClaims.filter(c => c.status === 'Paid').map(billFor)

/** Only accepted claims can be billed. Pre-authorizations are still awaiting a decision. */
export const canBill = (c: ProviderClaim) => c.status === 'Valid Claim' && !bills.some(b => b.claimNo === c.no)

export function submitBill(c: ProviderClaim, amount: number) {
  if (!canBill(c)) return null
  const bill: Bill = { ...billFor(c, 900 + bills.length), id: 'BILL-' + (1900 + bills.length), amount, on: isoNow(), status: 'Under process' }
  bills.unshift(bill)
  commit()
  return bill
}

let approvalSeq = 2215
let claimSeq = 7740
export function submitApproval(input: { record: PatientRecord; cardNo: string; patient: string; contact: string; diagnosis: string; cost: number; admission: string; stay: number }) {
  const { record, cardNo, patient, contact, diagnosis, cost, admission, stay } = input
  const card = record.cards.find(c => c.cardNo === cardNo)!
  const id = 'PA-' + approvalSeq++
  const claimNo = 'CLM-' + claimSeq++
  approvals.unshift({ id, claimNo, employee: record.employee, patient, cardNo, nationalId: record.nationalId, diagnosis, createdAt: isoNow(), contact })
  const end = new Date(admission + 'T00:00:00Z')
  end.setUTCDate(end.getUTCDate() + stay)
  providerClaims.unshift({
    no: claimNo, insured: record.employee, insuredId: record.employeeId, nationalId: record.nationalId, cardNo, policyNo: card.policyNo,
    patient, relation: card.people.find(p => p.name === patient)!.relation, diagnosis, service: 'Hospitalization Benefit',
    from: admission, to: end.toISOString().slice(0, 10), received: isoToday(), status: 'Pre-Authorization', amount: cost, paid: 0,
  })
  commit()
  return { id, claimNo }
}

export function replyToRequirement(c: ProviderClaim, reply: string) {
  c.reply = reply
  c.query = undefined
  c.status = 'Valid Claim'
  commit()
}

export const rating = {
  score: 4.3,
  metrics: [{ name: 'Claim accuracy', value: 92 }, { name: 'Complete documents first time', value: 84 }, { name: 'Patient satisfaction', value: 88 }, { name: 'Billing within package rates', value: 79 }, { name: 'Reply speed to doctor queries', value: 90 }],
  history: [{ m: 'Jul', v: 4.0 }, { m: 'Aug', v: 4.1 }, { m: 'Sep', v: 4.1 }, { m: 'Oct', v: 4.2 }, { m: 'Nov', v: 4.3 }],
}
export const rates = [
  { procedure: 'Appendectomy (laparoscopic)', rate: 185000 }, { procedure: 'Normal delivery', rate: 95000 }, { procedure: 'Cesarean delivery', rate: 210000 },
  { procedure: 'MRI brain', rate: 38000 }, { procedure: 'Dengue admission, 3 days', rate: 64000 }, { procedure: 'Knee arthroscopy', rate: 320000 },
  { procedure: 'Angiography', rate: 150000 }, { procedure: 'Gallbladder removal', rate: 240000 },
]
