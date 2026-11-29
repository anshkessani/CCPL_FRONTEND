/* Extra insurer insights kept from the earlier version. These are static portfolio figures. */
import { Card, PageHead } from '../ui/kit'
import DataTable from '../ui/DataTable'
import { ChartCard, bars, donut, trend } from '../ui/Charts'
import { network, tier, tierTone } from '../data/network'
import { COMPANY } from '../data/common'
import { pct, pkr } from '../lib/format'

const MONTHS = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov']
const series = (values: number[]) => MONTHS.map((m, i) => ({ m, v: values[i] }))
const named = (rows: [string, number][]) => rows.map(([n, v]) => ({ n, v }))

const PORTFOLIO = {
  lossRatio: series([58, 61, 66, 61, 72, 64]),
  premiumClaims: MONTHS.map((m, i) => ({ m, Premium: 4830000, Claims: [2800000, 2960000, 3190000, 2950000, 3480000, 3090000][i] })),
  category: named([['Hospitalization', 62], ['Outpatient', 21], ['Maternity', 11], ['Dental and optical', 6]]),
  city: named([['Karachi', 18400000], ['Lahore', 9200000], ['Islamabad', 4100000], ['Others', 2800000]]),
  average: series([41000, 43500, 44200, 42800, 47900, 45300]),
  outcome: MONTHS.map((m, i) => ({ m, Approved: [88, 90, 87, 91, 86, 89][i], Rejected: [12, 10, 13, 9, 14, 11][i] })),
  days: series([5.2, 4.8, 4.5, 4.1, 4.3, 3.9]),
  reasons: named([['Surgical', 9800000], ['Infections', 5100000], ['Heart', 4700000], ['Maternity', 4000000], ['Bones', 3300000]]),
}
const GROUPS = [
  { name: COMPANY.short, lives: 33, premium: 482000, paid: 3540000 },
  { name: 'Indus Textile Mills', lives: 240, premium: 3100000, paid: 21400000 },
  { name: 'Sunrise Logistics', lives: 85, premium: 1250000, paid: 7300000 },
]
const lossRatio = (g: (typeof GROUPS)[number]) => pct(g.paid, g.premium * 11)
const shortName = (n: string) => n.split(',')[0].replace(' University Hospital', '').replace(' Hospital', '')

export function Analytics() {
  return (<>
    <PageHead title="Analytics" sub="Where the money goes and how claims perform. Static demo figures."/>
    <div className="grid cols-2">
      <ChartCard title="Loss ratio by month" sub="Percent">{trend(PORTFOLIO.lossRatio, { domain: [40, 90] })}</ChartCard>
      <ChartCard title="Premium vs claims" sub="PKR per month">{trend(PORTFOLIO.premiumClaims, { keys: ['Premium', 'Claims'], area: true, fmt: pkr })}</ChartCard>
      <ChartCard title="Claims by category" sub="Percent of spend">{donut(PORTFOLIO.category)}</ChartCard>
      <ChartCard title="Spend by city" sub="PKR">{bars(PORTFOLIO.city, { fmt: pkr })}</ChartCard>
      <ChartCard title="Average claim size" sub="PKR">{trend(PORTFOLIO.average, { fmt: pkr })}</ChartCard>
      <ChartCard title="Approved vs rejected" sub="Percent of decided claims">{bars(PORTFOLIO.outcome, { x: 'm', keys: ['Approved', 'Rejected'], stack: true })}</ChartCard>
      <ChartCard title="Days from claim to decision" sub="Average">{trend(PORTFOLIO.days, { domain: [0, 7] })}</ChartCard>
      <ChartCard title="Top reasons for claims" sub="PKR">{bars(PORTFOLIO.reasons, { horizontal: true, fmt: pkr, color: 'var(--c3)' })}</ChartCard>
    </div>
  </>)
}

export function Network() {
  const rows = [...network].sort((a, b) => b.score - a.score)
  return (<>
    <PageHead title="Hospital network" sub="Ratings of the providers treating your members."/>
    <Card flush><DataTable rows={rows} rowKey={h => h.name} pageSize={10} columns={[
      { key: 'name', label: 'Provider', sort: h => h.name, render: h => <span className="strong">{h.name}</span> },
      { key: 'score', label: 'Rating', sort: h => h.score, render: h => <>{h.score} <span className={'pill ' + tierTone(h.score)}>{tier(h.score)}</span></> },
      { key: 'claims', label: 'Claims', right: true, sort: h => h.claims, render: h => h.claims },
      { key: 'spend', label: 'Spend', right: true, sort: h => h.spend, render: h => pkr(h.spend) },
      { key: 'days', label: 'Days to settle', right: true, sort: h => h.days, render: h => h.days },
    ]}/></Card>
    <div className="grid cols-2">
      <ChartCard title="Spend by provider" sub="PKR">{bars(rows.map(h => ({ n: shortName(h.name), v: h.spend })), { horizontal: true, fmt: pkr, labelWidth: 110 })}</ChartCard>
      <ChartCard title="Rating by provider" sub="Out of 5">{bars(rows.map(h => ({ n: shortName(h.name), v: h.score })), { horizontal: true, color: 'var(--c3)', labelWidth: 110 })}</ChartCard>
    </div>
  </>)
}

export function Groups() {
  return (<>
    <PageHead title="Client groups" sub="Employers insured under your policies."/>
    <Card flush><DataTable rows={GROUPS} rowKey={g => g.name} columns={[
      { key: 'name', label: 'Employer', sort: g => g.name, render: g => <span className="strong">{g.name}</span> },
      { key: 'lives', label: 'Lives', right: true, sort: g => g.lives, render: g => g.lives },
      { key: 'premium', label: 'Premium per month', right: true, sort: g => g.premium, render: g => pkr(g.premium) },
      { key: 'ratio', label: 'Loss ratio', right: true, sort: lossRatio, render: g => <span className={'pill ' + (lossRatio(g) > 70 ? 'warn' : 'ok')}>{lossRatio(g)}%</span> },
    ]}/></Card>
    <div className="grid cols-2">
      <ChartCard title="Loss ratio by group" sub="Percent">{bars(GROUPS.map(g => ({ n: g.name.split(' ')[0], v: lossRatio(g) })))}</ChartCard>
      <ChartCard title="Premium by group" sub="PKR per month">{donut(GROUPS.map(g => ({ n: g.name.split(' ')[0], v: g.premium })), pkr)}</ChartCard>
    </div>
  </>)
}
