import { seeded, day, MONTHS_YTD, SERVICE_CODES, type ClaimStatus } from './common'
import { member, policies, processed, personIn, policyById } from './member'

export const hrUser = { username: 'hr.meezantech', password: 'Client@1234', code: 'MZN-001', name: 'Sadaf Karim' }

export type Dependent = { name: string; relation: 'Spouse' | 'Son' | 'Daughter' | 'Mother' | 'Father'; age: number; gender: 'M' | 'F' }
export type Employee = { id: string; name: string; dept: string; age: number; gender: 'M' | 'F'; memberCode: string; status: 'Active' | 'Removed'; dependents: Dependent[] }

const dep = (name: string, relation: Dependent['relation'], age: number): Dependent => ({ name, relation, age, gender: relation === 'Daughter' || relation === 'Mother' ? 'F' : relation === 'Spouse' ? 'F' : 'M' })
const wife = (name: string, age: number) => dep(name, 'Spouse', age)
const husband = (name: string, age: number): Dependent => ({ name, relation: 'Spouse', age, gender: 'M' })

const list: [string, string, number, 'M' | 'F', Dependent[]][] = [
  [member.name, 'Engineering', 35, 'F', [husband('Bilal Khan', 34), dep('Zara Khan', 'Daughter', 6), dep('Nasreen Ahmed', 'Mother', 62), dep('Tariq Ahmed', 'Father', 66)]],
  ['Hamza Ali', 'Finance', 29, 'M', []],
  ['Sana Iqbal', 'Operations', 33, 'F', [husband('Faraz Iqbal', 36)]],
  ['Omar Farooq', 'Sales', 44, 'M', [wife('Amna Farooq', 41), dep('Rayan Farooq', 'Son', 12), dep('Hania Farooq', 'Daughter', 9)]],
  ['Maryam Siddiqui', 'HR', 27, 'F', [dep('Shahida Siddiqui', 'Mother', 57)]],
  ['Usman Tariq', 'Engineering', 38, 'M', [wife('Rabia Usman', 35), dep('Ibrahim Usman', 'Son', 7)]],
  ['Fatima Noor', 'Operations', 31, 'F', [husband('Saad Noor', 33)]],
  ['Ali Raza', 'Sales', 47, 'M', [wife('Hina Raza', 43), dep('Daniyal Raza', 'Son', 15)]],
  ['Hira Anwar', 'Finance', 41, 'F', [husband('Kamran Anwar', 45), dep('Mahnoor Anwar', 'Daughter', 13), dep('Ahmed Anwar', 'Son', 8)]],
  ['Kashif Mehmood', 'Operations', 53, 'M', [dep('Zubaida Mehmood', 'Mother', 76)]],
  ['Nida Hussain', 'Engineering', 39, 'F', [husband('Adeel Hussain', 42), dep('Eshal Hussain', 'Daughter', 10), dep('Rafiq Ahmad', 'Father', 68), dep('Kausar Ahmad', 'Mother', 64)]],
  ['Zain Abbas', 'Sales', 36, 'M', [wife('Mehwish Abbas', 32), dep('Musa Abbas', 'Son', 4), dep('Anaya Abbas', 'Daughter', 2)]],
]
export const employees: Employee[] = list.map(([name, dept, age, gender, dependents], i) => ({ id: 'E-' + (1001 + i), name, dept, age, gender, dependents, memberCode: 'MC-' + (1001 + i), status: 'Active' }))

export const isParent = (relation: string) => relation === 'Mother' || relation === 'Father'

/* Annual premium per company policy. */
export const PREMIUM: Record<string, number> = { opd: 1650000, ipd: 3180000, par: 1260000 }

export type InsuredPerson = { key: string; policyId: string; name: string; healthCode: string; memberCode: string; employeeId: string; employee: string; age: number; gender: 'M' | 'F'; relation: string }

/** One row per covered person per policy, grouped by employee. */
export function insuredPersons(): InsuredPerson[] {
  return employees.filter(e => e.status === 'Active').flatMap((e, ei) => policies.flatMap((p, pi) => {
    const all = [{ name: e.name, relation: 'Self', age: e.age, gender: e.gender }, ...e.dependents]
    const covered = all.filter(x => (p.id === 'par' ? isParent(x.relation) : !isParent(x.relation)))
    return covered.map((x, n) => {
      const known = e.id === member.employeeId ? p.people.find(k => k.name === x.name) : undefined
      return {
        key: `${p.id}-${e.id}-${x.name}`, policyId: p.id, name: x.name, relation: x.relation, age: x.age, gender: x.gender,
        healthCode: known?.healthCode || `H${pi + 1}-${e.id.slice(2)}${String(ei).padStart(2, '0')}-${String(n).padStart(2, '0')}`,
        memberCode: e.memberCode, employeeId: e.id, employee: e.name,
      }
    })
  }))
}

export type HrClaim = {
  no: string; policyId: string; empId: string; employee: string; patient: string; relation: string; age: number
  service: string; type: 'Reimbursement' | 'Cashless'; status: ClaimStatus; provider: string; panel: boolean
  claimed: number; payable: number; paid: number; date: string
}

const PANEL = ['Aga Khan University Hospital', 'Liaquat National Hospital', 'South City Hospital', 'Chughtai Lab, DHA', 'Ziauddin Hospital', 'Indus Hospital']
const OUTSIDE = ['Al-Shifa Clinic', 'City Dental Care', 'Family Health Centre']

function generate(): HrClaim[] {
  const r = seeded(2026)
  const own: HrClaim[] = processed.map(c => {
    const person = personIn(policyById(c.policyId), c.personId)!
    return {
      no: c.no, policyId: c.policyId, empId: member.employeeId, employee: member.name, patient: person.name, relation: person.relation, age: person.age,
      service: c.service, type: c.panel ? 'Cashless' : 'Reimbursement', status: c.status, provider: c.provider, panel: c.panel,
      claimed: c.claimed, payable: c.payable, paid: c.paid, date: c.date,
    }
  })
  const others = employees.slice(1)
  // Weighted so a few employees claim more often than the rest.
  const weighted = [...others, others[2], others[2], others[2], others[6], others[6], others[9], others[9], others[7]]
  const rest: HrClaim[] = Array.from({ length: 128 }, (_, i) => {
    const e = r.pick(weighted)
    const people = [{ name: e.name, relation: 'Self', age: e.age }, ...e.dependents]
    const who = r.chance(.38) ? people[0] : r.pick(people)
    const policyId = isParent(who.relation) ? 'par' : r.chance(.7) ? 'opd' : 'ipd'
    const month = 1 + Math.floor((i / 128) * 11)
    const recent = month >= 10
    const roll = r.int(1, 100)
    const status: ClaimStatus = recent
      ? roll <= 45 ? 'Paid' : roll <= 70 ? 'Valid Claim' : roll <= 80 ? 'Pre-Authorization' : roll <= 90 ? 'Requirement' : 'Rejected Claim'
      : roll <= 86 ? 'Paid' : roll <= 90 ? 'Valid Claim' : roll <= 93 ? 'Requirement' : 'Rejected Claim'
    const panel = status === 'Pre-Authorization' || r.chance(.68)
    const type = panel && (status === 'Pre-Authorization' || r.chance(.82)) ? 'Cashless' : 'Reimbursement'
    const claimed = policyId === 'opd' ? r.int(18, 120) * 100 : r.int(24, 150) * 1000
    const payable = status === 'Rejected Claim' ? 0 : Math.round((claimed * r.int(88, 100)) / 100 / 100) * 100
    const maternity = policyId === 'ipd' && who.relation !== 'Daughter' && who.relation !== 'Son' && r.chance(.14)
    const service = policyId === 'opd' ? 'OPD Pool' : maternity ? r.pick([SERVICE_CODES[0], SERVICE_CODES[2]]) : r.pick([SERVICE_CODES[1], SERVICE_CODES[1], SERVICE_CODES[3]])
    return {
      no: 'CLM-' + (5200 + i * 7), policyId, empId: e.id, employee: e.name, patient: who.name, relation: who.relation, age: who.age,
      service, type, status, panel, provider: panel ? r.pick(PANEL) : r.pick(OUTSIDE),
      claimed, payable, paid: status === 'Paid' ? payable : 0, date: day(2026, month, r.int(1, month === 11 ? 26 : 28)),
    }
  })
  return [...own, ...rest].sort((a, b) => b.date.localeCompare(a.date))
}
export const hrClaims = generate()

export const monthIndex = (iso: string) => Number(iso.slice(5, 7)) - 1
export const MONTHS = MONTHS_YTD

export type HrRequest = { id: string; type: string; who: string; date: string; status: 'Done' | 'Pending insurer' }
export const hrRequests: HrRequest[] = [
  { id: 'REQ-311', type: 'Add employee', who: 'Nida Hussain', date: '2026-11-24', status: 'Pending insurer' },
  { id: 'REQ-310', type: 'Add employee', who: 'Zain Abbas', date: '2026-11-18', status: 'Done' },
]

export const downloads = [
  { id: 'hospital-panel', title: 'Hospital panel list', use: 'Hospitals with a cashless arrangement', lines: ['Aga Khan University Hospital - Stadium Road, Karachi', 'Liaquat National Hospital - National Stadium Road, Karachi', 'South City Hospital - Clifton, Karachi', 'Ziauddin Hospital - North Nazimabad, Karachi', 'Indus Hospital - Korangi, Karachi'] },
  { id: 'lab-panel', title: 'Lab panel list', use: 'Laboratories on the panel', lines: ['Chughtai Lab - Phase 6, DHA, Karachi', 'Aga Khan Laboratory Collection Point - Gulshan, Karachi', 'Dr. Essa Laboratory - Saddar, Karachi'] },
  { id: 'opd-form', title: 'OPD claim form', use: 'Outpatient reimbursement claims', lines: ['Employee name:', 'Employee ID:', 'Patient name and relation:', 'Date of visit:', 'Amount paid (PKR):', 'Documents attached:', '', 'Signature:'] },
  { id: 'ipd-form', title: 'IPD claim form', use: 'Inpatient (hospital stay) claims', lines: ['Employee name:', 'Employee ID:', 'Patient name and relation:', 'Hospital:', 'Admission date:', 'Discharge date:', 'Amount paid (PKR):', '', 'Signature:'] },
  { id: 'intimation-form', title: 'Intimation form', use: 'Telling the insurer about an admission', lines: ['Employee name:', 'Health code:', 'Patient name:', 'Hospital:', 'Expected admission date:', 'Reason for admission:', '', 'Signature:'] },
  { id: 'plan-change-form', title: 'Change of plan form', use: 'Moving an employee to a different plan', lines: ['Employee name:', 'Employee ID:', 'Current plan:', 'New plan:', 'Effective from:', '', 'HR signature:'] },
  { id: 'add-dependent-form', title: 'Add dependent form', use: 'Adding a spouse, child or parent to a policy', lines: ['Employee name:', 'Employee ID:', 'Dependent name:', 'Relation:', 'Date of birth:', 'Gender:', '', 'HR signature:'] },
  { id: 'delete-dependent-form', title: 'Delete dependent form', use: 'Removing a dependent from a policy', lines: ['Employee name:', 'Employee ID:', 'Dependent name:', 'Relation:', 'Effective from:', 'Reason:', '', 'HR signature:'] },
]
