import { useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { LayoutDashboard, Files, CheckSquare, Landmark, LineChart, Hospital, Building2, Users as UsersIcon, ShieldCheck, Scale, Wallet } from 'lucide-react'
import Shell, { type NavGroup, type Notice } from '../ui/Shell'
import AuthLayout from '../ui/AuthLayout'
import LoginForm from '../ui/LoginForm'
import SupportModal from '../ui/SupportModal'
import Overview from './Overview'
import Claims from './Claims'
import ClaimDetail from './ClaimDetail'
import Approvals from './Approvals'
import { FundingList, FundingDetail } from './Funding'
import { Partners, Users } from './Admin'
import { Analytics, Network, Groups } from './Extras'
import { bridges, claims, partnerById, proposals, roleOf, userByEmail, totalOf, PARTNER_PASSWORD, ROLE_NAMES, type User } from '../data/partner'
import { useStore } from '../lib/store'
import { getSession, setSession, clearSession } from '../lib/session'
import { pkr } from '../lib/format'

/** The signed-in user, or null if they are signed out, disabled or their insurer is suspended. */
function currentUser(): User | null {
  const email = getSession('partner')
  const user = email ? userByEmail(email) : undefined
  return user && !blocked(user) ? user : null
}
function blocked(u: User) {
  if (u.status === 'Disabled') return 'This account is disabled and cannot sign in.'
  if (partnerById(u.partnerId)?.status === 'Suspended') return 'Your insurer’s access is suspended.'
  return ''
}

const DEMO_USERS: [string, string][] = [['admin@jubilee.example', 'Partner admin'], ['reviewer@jubilee.example', 'Reviewer'], ['viewer@jubilee.example', 'Viewer'], ['ops@crescentcare.example', 'Portal admin'], ['former@jubilee.example', 'Disabled user']]

function SignIn() {
  const [support, setSupport] = useState(false)
  return (<AuthLayout portal="partner" name="Partner Portal" headline="Decide on claims with the full picture." lede="Watch your claims pool, review valid claims and request bridge funding."
    points={[{ icon: Wallet, text: 'Live view of pool health' }, { icon: Scale, text: 'Maker-checker approvals' }, { icon: ShieldCheck, text: 'You only see your own company’s data' }]}>
    <div><h1>Insurer sign in</h1><p className="muted">Use your work email. Production uses single sign-on.</p></div>
    <LoginForm userLabel="Work email" demo={{ user: DEMO_USERS[0][0], password: PARTNER_PASSWORD }}
      onSubmit={({ user, password }) => {
        const found = userByEmail(user)
        if (!found || password !== PARTNER_PASSWORD) return 'The email or password is incorrect.'
        const why = blocked(found)
        if (why) return why
        setSession('partner', found.email)
        return ''
      }}
      extra={fill => <><span className="muted">Or try another role:</span><div className="chips">{DEMO_USERS.slice(1).map(([email, label]) => <button type="button" className="chip" key={email} onClick={() => fill(email)}>{label}</button>)}</div></>}/>
    <button type="button" className="link" style={{ alignSelf: 'center' }} onClick={() => setSupport(true)}>Need help signing in?</button>
    {support && <SupportModal onClose={() => setSupport(false)}/>}
  </AuthLayout>)
}

function notices(user: User): Notice[] {
  const mine = claims.filter(c => c.partnerId === user.partnerId)
  const out: Notice[] = []
  bridges.filter(b => b.partnerId === user.partnerId && b.status === 'Awaiting selection').forEach(b => out.push({ kind: 'ok', title: `${b.ref} is approved`, body: 'Claims need to be selected for funding.', to: '/partner/funding/' + b.ref, action: 'Open request' }))
  const waiting = proposals.filter(p => p.partnerId === user.partnerId && p.status === 'pending')
  if (waiting.length) out.push({ kind: 'warn', title: `${waiting.length} ${waiting.length === 1 ? 'proposal is' : 'proposals are'} waiting for approval`, to: '/partner/approvals', action: 'Open approvals' })
  const pending = mine.filter(c => c.status === 'Pending review')
  if (pending.length) out.push({ kind: 'money', title: `${pending.length} claims are pending review`, body: pkr(totalOf(pending.map(c => c.no))) + ' in total.', to: '/partner/claims', action: 'Review claims' })
  const held = mine.filter(c => c.paymentFlag)
  if (held.length) out.push({ kind: 'warn', title: `${held.length} payment needs attention`, body: held.map(c => `${c.no}: ${c.paymentFlag}`).join(', '), to: '/partner/claims?stage=' + encodeURIComponent('In payment'), action: 'View' })
  return out
}

export default function PartnerPortal() {
  useStore()
  const user = currentUser()
  if (!user) return <SignIn/>
  const role = roleOf(user)
  const staff = role === 'portal'
  const insurer = partnerById(user.partnerId)

  const nav: NavGroup[] = staff
    ? [{ title: 'Administration', items: [{ to: '/partner/admin/partners', label: 'Partners', icon: Building2 }, { to: '/partner/admin/users', label: 'Users', icon: UsersIcon }] }]
    : [
      { items: [
        { to: '/partner', label: 'Overview', icon: LayoutDashboard, end: true }, { to: '/partner/claims', label: 'Claims', icon: Files },
        { to: '/partner/approvals', label: 'Approvals', icon: CheckSquare, count: proposals.filter(p => p.partnerId === user.partnerId && p.status === 'pending').length },
        { to: '/partner/funding', label: 'Bridge funding', icon: Landmark, count: bridges.filter(b => b.partnerId === user.partnerId && b.status === 'Awaiting selection').length },
      ] },
      // Portfolio figures are sample data for the first insurer only.
      ...(user.partnerId === 'jub' ? [{ title: 'More', items: [{ to: '/partner/analytics', label: 'Analytics', icon: LineChart }, { to: '/partner/network', label: 'Hospital network', icon: Hospital }, { to: '/partner/groups', label: 'Client groups', icon: Building2 }] }] : []),
    ]

  return (<Shell portal="partner" portalName="Partner Portal" nav={nav}
    user={{ name: user.name, detail: ROLE_NAMES[role] }}
    org={{ name: insurer?.name || 'Crescent Care', detail: staff ? 'Portal administration' : ROLE_NAMES[role] }}
    notices={staff ? [] : notices(user)}
    onLogout={() => clearSession('partner')}>
    {staff
      ? <Routes>
        <Route path="admin/partners" element={<Partners/>}/>
        <Route path="admin/users" element={<Users me={user}/>}/>
        <Route path="*" element={<Navigate to="/partner/admin/partners" replace/>}/>
      </Routes>
      : <Routes>
        <Route index element={<Overview user={user}/>}/>
        <Route path="claims" element={<Claims user={user}/>}/>
        <Route path="claims/:no" element={<ClaimDetail user={user}/>}/>
        <Route path="approvals" element={<Approvals user={user}/>}/>
        <Route path="funding" element={<FundingList user={user}/>}/>
        <Route path="funding/:ref" element={<FundingDetail user={user}/>}/>
        {user.partnerId === 'jub' && <>
          <Route path="analytics" element={<Analytics/>}/>
          <Route path="network" element={<Network/>}/>
          <Route path="groups" element={<Groups/>}/>
        </>}
        <Route path="*" element={<Navigate to="/partner" replace/>}/>
      </Routes>}
  </Shell>)
}
