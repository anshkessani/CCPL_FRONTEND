import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Wallet, CircleDollarSign, Lock, HandCoins, ArrowRight, RefreshCw, Undo2 } from 'lucide-react'
import { Alert, Card, PageHead, Stat, Status } from '../ui/kit'
import ClaimTable from './ClaimTable'
import { bridges, claims, partnerById, poolStats, roleOf, type Claim, type User } from '../data/partner'
import { pct, pkr, pkrShort, sum } from '../lib/format'

const PIPELINE = ['Pending review', 'Bridge funding', 'Approved', 'In payment', 'Paid'] as const

export default function Overview({ user }: { user: User }) {
  const nav = useNavigate()
  const partner = partnerById(user.partnerId)!
  const mine = claims.filter(c => c.partnerId === partner.id)
  const [stage, setStage] = useState<(typeof PIPELINE)[number]>('Pending review')
  const [updated, setUpdated] = useState(new Date())
  const [offline, setOffline] = useState(false)
  // Figures refresh on their own every 15 seconds.
  useEffect(() => { const t = setInterval(() => setUpdated(new Date()), 15000); return () => clearInterval(t) }, [])

  const pools = partner.pools.map(p => ({ ...p, stats: poolStats(partner.id, p) }))
  const all = (k: 'balance' | 'free' | 'promised' | 'owed') => sum(pools, p => p.stats[k])
  const money = (n: number) => (offline ? 'Unavailable' : pkrShort(n))
  const full = (n: number) => (offline ? 'Finance system unreachable' : pkr(n))
  const health = pools.some(p => p.stats.health === 'Overdrawn') ? 'Overdrawn' : pools.some(p => p.stats.health === 'Running low') ? 'Running low' : 'Healthy'
  const at = (s: string) => mine.filter(c => c.status === s)
  const total = (list: Claim[]) => sum(list, c => c.approved)
  const returned = at('Returned')
  const awaiting = bridges.filter(b => b.partnerId === partner.id && b.status === 'Awaiting selection')

  return (<>
    <PageHead title={partner.name} sub="Your claims pool and where every claim stands.">
      <span className="cluster small muted"><RefreshCw size={13}/>Auto-refresh on · updated {updated.toLocaleTimeString('en-GB')}</span>
    </PageHead>

    {awaiting.map(b => <Alert key={b.ref} tone="ok"><div className="between"><span><strong>Bridge funding {b.ref} is approved.</strong> {roleOf(user) === 'admin' ? 'Choose which claims the company should fund.' : 'The partner admin now selects the claims to fund.'}</span>
      <button className="btn sm primary" onClick={() => nav('/partner/funding/' + b.ref)}>{roleOf(user) === 'admin' ? 'Select claims' : 'View request'}<ArrowRight size={13}/></button></div></Alert>)}
    {offline && <Alert tone="warn">The finance system is unreachable, so pool figures are unavailable. Claim counts are still up to date.</Alert>}

    <div className="stats four">
      <Stat index={0} icon={Wallet} tone="indigo" label="Money in your pool" value={money(all('balance'))} hint={full(all('balance'))}/>
      <Stat index={1} icon={CircleDollarSign} tone="green" label="Free for new approvals" value={money(all('free'))} hint={full(all('free'))}/>
      <Stat index={2} icon={Lock} tone="amber" label="Promised to approved claims" value={money(all('promised'))} hint={full(all('promised'))}/>
      <Stat index={3} icon={HandCoins} tone="rose" label="Owed to the company" value={money(all('owed'))} hint={offline ? full(0) : 'Bridge funding to repay'}/>
    </div>

    <Card title="Pool health" action={!offline && <Status value={health}/>}>
      <div className="grid cols-2">{pools.map(p => {
        const used = pct(p.stats.promised, p.stats.balance)
        return (<div key={p.code}>
          <div className="between"><div><strong>{p.name}</strong><div className="muted small">{p.code}</div></div>{!offline && <Status value={p.stats.health}/>}</div>
          {offline ? <p className="muted small" style={{ marginTop: 10 }}>Figures unavailable.</p> : <>
            <div className="pool-bar" role="img" aria-label={`${used}% of ${p.name} is promised`}><i style={{ width: Math.min(100, used) + '%', background: 'var(--c2)' }}/><i style={{ width: Math.max(0, 100 - used) + '%', background: 'var(--c1)' }}/></div>
            <div className="legend"><span style={{ '--k': 'var(--c2)' } as React.CSSProperties}>Promised {pkr(p.stats.promised)}</span><span style={{ '--k': 'var(--c1)' } as React.CSSProperties}>Free {pkr(p.stats.free)}</span></div>
          </>}
        </div>)
      })}</div>
    </Card>

    <Card title="Claim pipeline" sub="Select a step to list its claims" action={<Link className="btn sm" to="/partner/claims?stage=Returned"><Undo2 size={13}/>{returned.length} returned to claims department</Link>}>
      <div className="pipeline">{PIPELINE.map(s => {
        const list = at(s)
        return (<button type="button" key={s} className={'stage' + (stage === s ? ' on' : '')} aria-pressed={stage === s} onClick={() => setStage(s)}>
          <small>{s}</small><b>{list.length}</b><span>{pkr(total(list))}</span>
          {s === 'Approved' && <em>Pool {pkrShort(total(list.filter(c => c.source === 'Pool')))} · Bridge {pkrShort(total(list.filter(c => c.source === 'Bridge funding')))}</em>}
        </button>)
      })}</div>
    </Card>

    <Card flush title={`${stage} claims`} sub="Newest first. Open a claim to see its full history." action={<Link className="btn sm" to={'/partner/claims?stage=' + encodeURIComponent(stage)}>Open in Claims<ArrowRight size={13}/></Link>}>
      <ClaimTable key={stage} rows={at(stage)} pageSize={6}/>
    </Card>

    <div className="demo-strip"><div><b>Demo control.</b> Shows how the overview behaves if the finance system cannot be reached.</div>
      <button className="btn sm" onClick={() => setOffline(!offline)}>{offline ? 'Reconnect finance system' : 'Simulate finance outage'}</button></div>
  </>)
}
