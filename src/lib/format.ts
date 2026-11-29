export const pkr = (n: number) => 'PKR ' + Math.round(n).toLocaleString('en-US')

/** Compact numbers for tiles and chart axes: 1.2M, 45k */
export const short = (n: number) => {
  const a = Math.abs(n)
  if (a >= 1_000_000) return +(n / 1_000_000).toFixed(2) + 'M'
  if (a >= 1_000) return +(n / 1_000).toFixed(a >= 100_000 ? 0 : 1) + 'k'
  return String(Math.round(n))
}
export const pkrShort = (n: number) => 'PKR ' + short(n)
export const num = (n: number) => n.toLocaleString('en-US')
export const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0)

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const monthName = (i: number) => MONTHS[i]

/** '2026-11-05' -> '05 Nov 2026' */
export const fmtDate = (iso?: string) => {
  if (!iso) return 'N/A'
  const [y, m, d] = iso.slice(0, 10).split('-')
  return `${d} ${MONTHS[Number(m) - 1]} ${y}`
}
export const fmtDateTime = (iso?: string) => (iso ? fmtDate(iso) + (iso.length > 10 ? ', ' + iso.slice(11, 16) : '') : 'N/A')

const pad = (n: number) => String(n).padStart(2, '0')
export const isoToday = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }
export const isoNow = () => { const d = new Date(); return `${isoToday()}T${pad(d.getHours())}:${pad(d.getMinutes())}` }

export const firstName = (n: string) => n.split(' ')[0]
export const initials = (n: string) => n.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase()
export const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening' }
export const sum = <T,>(rows: T[], pick: (r: T) => number) => rows.reduce((a, r) => a + pick(r), 0)
export const has = (text: string, query: string) => text.toLowerCase().includes(query.trim().toLowerCase())

/** National ID in the 00000-0000000-0 shape, dashes added while typing. */
export const formatCnic = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 13)
  return [d.slice(0, 5), d.slice(5, 12), d.slice(12)].filter(Boolean).join('-')
}
