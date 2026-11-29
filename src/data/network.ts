export const tier = (s: number) => (s >= 4.5 ? 'Platinum' : s >= 4 ? 'Gold' : 'Silver')
export const tierTone = (s: number) => (tier(s) === 'Platinum' ? 'violet' : tier(s) === 'Gold' ? 'warn' : '')

export const network = [
  { name: 'Aga Khan University Hospital', city: 'Karachi', score: 4.7, claims: 128, spend: 21800000, days: 3.1 },
  { name: 'Chughtai Lab, DHA', city: 'Karachi', score: 4.5, claims: 340, spend: 4100000, days: 1.8 },
  { name: 'Liaquat National Hospital', city: 'Karachi', score: 4.3, claims: 96, spend: 14200000, days: 4.0 },
  { name: 'South City Hospital', city: 'Karachi', score: 4.0, claims: 61, spend: 7900000, days: 4.6 },
  { name: 'Dawaai Pharmacy, Tariq Road', city: 'Karachi', score: 3.9, claims: 410, spend: 2600000, days: 2.2 },
]

export const hospitals = [
  { name: 'Aga Khan University Hospital', area: 'Stadium Road, Karachi', cashless: true, services: ['Emergency', 'Maternity', 'Cardiology'] },
  { name: 'Liaquat National Hospital', area: 'National Stadium Road, Karachi', cashless: true, services: ['Emergency', 'Orthopedics', 'Oncology'] },
  { name: 'South City Hospital', area: 'Clifton, Karachi', cashless: true, services: ['Maternity', 'Pediatrics'] },
  { name: 'Chughtai Lab, DHA', area: 'Phase 6, DHA, Karachi', cashless: true, services: ['Lab tests', 'Radiology'] },
  { name: 'Dawaai Pharmacy, Tariq Road', area: 'Tariq Road, Karachi', cashless: true, services: ['Pharmacy'] },
  { name: 'Al-Shifa Clinic', area: 'Gulshan-e-Iqbal, Karachi', cashless: false, services: ['General practice'] },
  { name: 'City Dental Care', area: 'Bahadurabad, Karachi', cashless: false, services: ['Dental'] },
]
