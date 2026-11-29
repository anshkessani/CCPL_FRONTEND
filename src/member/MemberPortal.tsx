import { useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { LayoutDashboard, UserRound, Gauge, FileText, MapPin, ScrollText, Video, CalendarCheck } from 'lucide-react'
import Shell, { type Notice } from '../ui/Shell'
import { Modal, Success } from '../ui/kit'
import SignIn from './SignIn'
import Dashboard from './Dashboard'
import Profile from './Profile'
import Utilization from './Utilization'
import Claims from './Claims'
import { FindCare, CoverTerms } from './FindCare'
import { member, policies, processed, submissions, usedBy } from '../data/member'
import { useStore } from '../lib/store'
import { getSession, clearSession } from '../lib/session'
import { pct, pkr } from '../lib/format'

function notices(): Notice[] {
  const out: Notice[] = []
  policies.forEach(p => {
    const limits = p.shared ? [{ who: 'your family’s', limit: p.familyLimit!, used: usedBy(p.id) }] : p.people.map(x => ({ who: x.name.split(' ')[0] + '’s', limit: x.limit!, used: usedBy(p.id, x.id) }))
    limits.filter(l => l.used / l.limit >= .7).forEach(l => out.push({ kind: 'warn', title: `${pct(l.used, l.limit)}% of ${l.who} ${p.type.toLowerCase()} limit is used`, body: `${pkr(l.limit - l.used)} left this policy year.`, to: '/member/utilization', action: 'See limits' }))
  })
  processed.filter(c => c.status === 'Valid Claim').forEach(c => out.push({ kind: 'ok', title: `Claim ${c.no} is accepted`, body: `${pkr(c.payable)} is waiting for payment.`, to: '/member/claims', action: 'View claims' }))
  const waiting = submissions.filter(s => s.claimant === member.name)
  if (waiting.length) out.push({ kind: 'tip', title: `${waiting.length} ${waiting.length === 1 ? 'claim is' : 'claims are'} with the insurer`, body: 'Nothing more is needed from you right now.', to: '/member/claims', action: 'Track' })
  return out
}

const DOCTORS = [{ name: 'Dr. Hina Qamar', field: 'General physician', slot: 'Today, 6:30 PM' }, { name: 'Dr. Salman Raees', field: 'Paediatrician', slot: 'Today, 8:00 PM' }, { name: 'Dr. Mehwish Aziz', field: 'Dermatologist', slot: 'Tomorrow, 11:00 AM' }]

function DoctorOnline({ onClose }: { onClose: () => void }) {
  const [booked, setBooked] = useState<(typeof DOCTORS)[number] | null>(null)
  return (<Modal title="Doctor Online" sub="Online doctor consultation" onClose={onClose}>
    {booked
      ? <Success title="Consultation requested" actions={<button className="btn primary" onClick={onClose}>Done</button>}>{booked.name}, {booked.slot}. This demo does not place a real booking or call.</Success>
      : <div className="list">{DOCTORS.map(d => <div className="row-item" key={d.name}><span className="tile-icon"><Video size={19}/></span><div className="grow"><b>{d.name}</b><small>{d.field} · {d.slot}</small></div>
        <button className="btn sm primary" onClick={() => setBooked(d)}><CalendarCheck size={14}/>Book</button></div>)}</div>}
  </Modal>)
}

export default function MemberPortal() {
  useStore()
  const [doctor, setDoctor] = useState(false)
  if (!getSession('member')) return <SignIn as="member"/>

  return (<Shell portal="member" portalName="Member Portal"
    user={{ name: member.name, detail: member.employer }}
    notices={notices()}
    accountActions={[{ label: 'Doctor Online', icon: Video, onClick: () => setDoctor(true) }]}
    onLogout={() => clearSession('member')}
    nav={[
      { items: [{ to: '/member', label: 'Dashboard', icon: LayoutDashboard, end: true }, { to: '/member/profile', label: 'Profile', icon: UserRound }, { to: '/member/utilization', label: 'Utilization', icon: Gauge }, { to: '/member/claims', label: 'My Claims', icon: FileText }] },
      { title: 'More', items: [{ to: '/member/hospitals', label: 'Find care', icon: MapPin }, { to: '/member/cover', label: 'Cover terms', icon: ScrollText }] },
    ]}>
    <Routes>
      <Route index element={<Dashboard/>}/>
      <Route path="profile" element={<Profile/>}/>
      <Route path="utilization" element={<Utilization/>}/>
      <Route path="claims" element={<Claims/>}/>
      <Route path="hospitals" element={<FindCare/>}/>
      <Route path="cover" element={<CoverTerms/>}/>
      <Route path="policy" element={<Navigate to="/member/utilization" replace/>}/>
      <Route path="*" element={<Navigate to="/member" replace/>}/>
    </Routes>
    {doctor && <DoctorOnline onClose={() => setDoctor(false)}/>}
  </Shell>)
}
