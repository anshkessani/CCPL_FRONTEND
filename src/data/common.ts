export const HELPLINE = '+92 21 3822 273'
export const COMPANY = { name: 'Meezan Technologies Pvt Ltd', short: 'Meezan Technologies', code: 'MZN-001' }
export const INSURER = 'Jubilee Health Insurance'

export type ClaimStatus = 'Paid' | 'Valid Claim' | 'Rejected Claim' | 'Pre-Authorization' | 'Requirement'
export const CLAIM_STATUSES: ClaimStatus[] = ['Paid', 'Valid Claim', 'Rejected Claim', 'Pre-Authorization', 'Requirement']
export const SERVICE_CODES = ['Normal Delivery', 'Hospitalization Benefit', 'Caesarean Section', 'Major Medical Care', 'OPD Pool']
export const MONTHS_YTD = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov']

/** Repeatable pseudo-random numbers, so the demo data is the same on every load. */
export function seeded(seed: number) {
  let s = seed >>> 0
  const next = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296
  return {
    int: (min: number, max: number) => min + Math.floor(next() * (max - min + 1)),
    pick: <T,>(list: T[]): T => list[Math.floor(next() * list.length)],
    chance: (p: number) => next() < p,
  }
}
export const day = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
