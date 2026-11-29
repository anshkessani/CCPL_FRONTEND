import { Routes, Route, Navigate } from 'react-router-dom'
import { LayoutDashboard, FileBarChart, Download, Users, LineChart, ListChecks, Receipt } from 'lucide-react'
import Shell, { type Notice } from '../ui/Shell'
import SignIn from '../member/SignIn'
import HrDashboard from './Dashboard'
import Reports from './Reports'
import Downloads from './Downloads'
import { Employees, Insights, Requests, Invoices } from './Extras'
import { hrUser, hrRequests, hrClaims } from '../data/hr'
import { COMPANY } from '../data/common'
import { useStore } from '../lib/store'
import { getSession, clearSession } from '../lib/session'
import { pkr } from '../lib/format'
import { totals } from './analysis'

function notices(pending: number): Notice[] {
  const t = totals(hrClaims)
  const out: Notice[] = [{ kind: 'money', title: 'Invoice INV-2611 is due on 05 Dec', body: 'November premium for your group policies.', to: '/client/invoices', action: 'View invoice' }]
  if (pending) out.push({ kind: 'warn', title: `${pending} employee ${pending === 1 ? 'change is' : 'changes are'} waiting for the insurer`, body: 'New joiners are covered once the insurer confirms.', to: '/client/requests', action: 'See requests' })
  if (t.requirement) out.push({ kind: 'tip', title: `${t.requirement} claims are waiting on documents`, to: '/client/reports', action: 'Open reports' })
  out.push({ kind: 'tip', title: `${pkr(t.outstandingAmount)} is outstanding`, body: `${t.outstandingCount} claims are still open.`, to: '/client', action: 'View dashboard' })
  return out
}

export default function HrPortal() {
  useStore()
  if (!getSession('hr')) return <SignIn as="hr"/>
  const pending = hrRequests.filter(r => r.status !== 'Done').length

  return (<Shell portal="hr" portalName="HR Portal"
    user={{ name: hrUser.name, detail: COMPANY.name }}
    org={{ name: COMPANY.name, detail: 'Company code ' + COMPANY.code }}
    notices={notices(pending)}
    onLogout={() => clearSession('hr')}
    nav={[
      { items: [{ to: '/client', label: 'Dashboard', icon: LayoutDashboard, end: true }, { to: '/client/reports', label: 'Reports', icon: FileBarChart }, { to: '/client/downloads', label: 'Downloads', icon: Download }] },
      { title: 'More', items: [{ to: '/client/employees', label: 'Employees', icon: Users }, { to: '/client/insights', label: 'Insights', icon: LineChart }, { to: '/client/requests', label: 'Requests', icon: ListChecks, count: pending }, { to: '/client/invoices', label: 'Invoices', icon: Receipt }] },
    ]}>
    <Routes>
      <Route index element={<HrDashboard/>}/>
      <Route path="reports" element={<Reports/>}/>
      <Route path="downloads" element={<Downloads/>}/>
      <Route path="employees" element={<Employees/>}/>
      <Route path="insights" element={<Insights/>}/>
      <Route path="requests" element={<Requests/>}/>
      <Route path="invoices" element={<Invoices/>}/>
      <Route path="utilization" element={<Navigate to="/client/insights" replace/>}/>
      <Route path="*" element={<Navigate to="/client" replace/>}/>
    </Routes>
  </Shell>)
}
