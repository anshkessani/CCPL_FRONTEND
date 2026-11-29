import { Routes, Route, Navigate } from 'react-router-dom'
import { LayoutDashboard, FileBarChart, ClipboardCheck, ReceiptText, BadgeCheck, Tags, Star } from 'lucide-react'
import Shell, { type Notice } from '../ui/Shell'
import AuthLayout from '../ui/AuthLayout'
import LoginForm from '../ui/LoginForm'
import SupportModal from '../ui/SupportModal'
import ProviderDashboard from './Dashboard'
import Reports from './Reports'
import Approval from './Approval'
import Bills from './Bills'
import { Eligibility, RateCard, Rating } from './Extras'
import { provider, providerUser, providerClaims, canBill, rating } from '../data/provider'
import { useStore } from '../lib/store'
import { getSession, setSession, clearSession } from '../lib/session'
import { useState } from 'react'

function SignIn() {
  const [support, setSupport] = useState(false)
  return (<AuthLayout portal="provider" name="Provider Portal" headline="Built for busy hospital desks." lede="Follow claims, request approval before admission, and submit bills."
    points={[{ icon: FileBarChart, text: 'Every claim, filtered by status' }, { icon: ClipboardCheck, text: 'Guided approval requests in five steps' }, { icon: ReceiptText, text: 'Bills sent and tracked in one place' }]}>
    <div><h1>Provider sign in</h1><p className="muted">Use your hospital’s username and password.</p></div>
    <LoginForm demo={{ user: providerUser.username, password: providerUser.password }} onSubmit={({ user, password }) => {
      if (user !== providerUser.username || password !== providerUser.password) return 'The username or password is incorrect.'
      setSession('provider', user)
      return ''
    }}/>
    <button type="button" className="link" style={{ alignSelf: 'center' }} onClick={() => setSupport(true)}>Need help signing in?</button>
    {support && <SupportModal onClose={() => setSupport(false)}/>}
  </AuthLayout>)
}

function notices(): Notice[] {
  const out: Notice[] = providerClaims.filter(c => c.status === 'Requirement' && c.query)
    .slice(0, 3).map(c => ({ kind: 'warn' as const, title: `Reply needed for ${c.no} (${c.patient})`, body: c.query, to: '/provider/reports', action: 'Open reports' }))
  const ready = providerClaims.filter(canBill).length
  if (ready) out.push({ kind: 'money', title: `${ready} claims are ready to bill`, to: '/provider/bills', action: 'Go to bills' })
  const low = [...rating.metrics].sort((a, b) => a.value - b.value)[0]
  out.push({ kind: 'tip', title: `Lowest rating area: ${low.name} (${low.value}%)`, to: '/provider/rating', action: 'See rating' })
  return out
}

export default function ProviderPortal() {
  useStore()
  if (!getSession('provider')) return <SignIn/>
  const replies = providerClaims.filter(c => c.status === 'Requirement' && c.query).length

  return (<Shell portal="provider" portalName="Provider Portal"
    user={{ name: providerUser.name, detail: provider.name }}
    org={{ name: provider.name, detail: `${provider.code} · ${provider.city}` }}
    notices={notices()}
    onLogout={() => clearSession('provider')}
    nav={[
      { items: [{ to: '/provider', label: 'Dashboard', icon: LayoutDashboard, end: true }, { to: '/provider/reports', label: 'Reports', icon: FileBarChart, count: replies }, { to: '/provider/approval', label: 'Approval', icon: ClipboardCheck }, { to: '/provider/bills', label: 'Bills', icon: ReceiptText }] },
      { title: 'More', items: [{ to: '/provider/eligibility', label: 'Eligibility', icon: BadgeCheck }, { to: '/provider/rates', label: 'Rate card', icon: Tags }, { to: '/provider/rating', label: 'My rating', icon: Star }] },
    ]}>
    <Routes>
      <Route index element={<ProviderDashboard/>}/>
      <Route path="reports" element={<Reports/>}/>
      <Route path="approval" element={<Approval/>}/>
      <Route path="bills" element={<Bills/>}/>
      <Route path="eligibility" element={<Eligibility/>}/>
      <Route path="rates" element={<RateCard/>}/>
      <Route path="rating" element={<Rating/>}/>
      <Route path="claims" element={<Navigate to="/provider/reports" replace/>}/>
      <Route path="preauth" element={<Navigate to="/provider/approval" replace/>}/>
      <Route path="*" element={<Navigate to="/provider" replace/>}/>
    </Routes>
  </Shell>)
}
