import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { IdCard, PieChart, FileCheck2, BarChart3, Users, Download, LifeBuoy, UserPlus } from 'lucide-react'
import AuthLayout from '../ui/AuthLayout'
import LoginForm from '../ui/LoginForm'
import SupportModal from '../ui/SupportModal'
import { Field, Modal, Success, Tabs } from '../ui/kit'
import { setSession } from '../lib/session'
import { formatCnic } from '../lib/format'
import { memberUser } from '../data/member'
import { hrUser } from '../data/hr'

function SignUp({ onClose }: { onClose: () => void }) {
  const [f, setF] = useState({ cnic: '', email: '' })
  const [done, setDone] = useState(false)
  const valid = f.cnic.length === 15 && /^\S+@\S+\.\S+$/.test(f.email)
  return (<Modal title="Create your account" sub="For employees covered through their employer" size="sm" onClose={onClose}>
    {done
      ? <Success title="Request received" actions={<button className="btn primary" onClick={onClose}>Back to sign in</button>}>This demo does not create accounts or send email. Use the demo sign-in to explore the portal.</Success>
      : <form className="form" onSubmit={e => { e.preventDefault(); if (valid) setDone(true) }}>
        <Field label="National ID" required><input inputMode="numeric" placeholder="00000-0000000-0" value={f.cnic} onChange={e => setF({ ...f, cnic: formatCnic(e.target.value) })}/></Field>
        <Field label="Work email" required><input type="email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })}/></Field>
        <button type="submit" className="btn primary lg" disabled={!valid}>Request access</button>
      </form>}
  </Modal>)
}

/** One sign-in page for members and HR users. HR users also give a company code. */
export default function SignIn({ as }: { as: 'member' | 'hr' }) {
  const nav = useNavigate()
  const [modal, setModal] = useState<'' | 'signup' | 'support'>('')
  const hr = as === 'hr'

  const submit = ({ user, password, code }: { user: string; password: string; code: string }) => {
    if (hr) {
      if (code.toUpperCase() !== hrUser.code || user !== hrUser.username || password !== hrUser.password) return 'The company code, username or password is incorrect.'
      setSession('hr', user)
    } else {
      if (user !== memberUser.username || password !== memberUser.password) return 'The username or password is incorrect.'
      setSession('member', user)
    }
    return ''
  }

  return (<AuthLayout portal={as} name={hr ? 'HR Portal' : 'Member Portal'}
    headline={hr ? 'Your company’s health cover, in one view.' : 'Your health cover, clear and close at hand.'}
    lede={hr ? 'Monitor who is covered, what you pay in premium, and how claims are trending.' : 'Check your cover, see how much of each limit is used, and submit and track claims.'}
    points={hr
      ? [{ icon: Users, text: 'People covered and premium paid' }, { icon: BarChart3, text: 'Claim costs and monthly trends' }, { icon: Download, text: 'Filterable reports and forms' }]
      : [{ icon: IdCard, text: 'Digital insurance cards for every policy' }, { icon: PieChart, text: 'Live view of limits for your whole family' }, { icon: FileCheck2, text: 'Reimbursement claims, tracked to payment' }]}>
    <div><h1>Welcome back</h1><p className="muted">Sign in to continue to your portal.</p></div>
    <Tabs label="Sign in as" value={as} onChange={v => nav(v === 'hr' ? '/client' : '/member')} items={[{ id: 'member', label: 'Member' }, { id: 'hr', label: 'HR user' }]}/>
    <LoginForm key={as} demo={hr ? { user: hrUser.username, password: hrUser.password, code: hrUser.code } : { user: memberUser.username, password: memberUser.password }} onSubmit={submit}/>
    <div className="between">
      <button type="button" className="link" onClick={() => setModal('signup')}><UserPlus size={14}/>Sign up for an account</button>
      <button type="button" className="link" onClick={() => setModal('support')}><LifeBuoy size={14}/>Support</button>
    </div>
    {modal === 'signup' && <SignUp onClose={() => setModal('')}/>}
    {modal === 'support' && <SupportModal onClose={() => setModal('')}/>}
  </AuthLayout>)
}
