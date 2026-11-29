/* Portal administration, used by company staff only. */
import { useState } from 'react'
import { Plus, RefreshCw, Pencil, UserPlus, Wallet, PauseCircle, PlayCircle } from 'lucide-react'
import { Alert, Card, Field, KV, Modal, PageHead, Select, Status, toast } from '../ui/kit'
import DataTable from '../ui/DataTable'
import { partners, users, partnerById, userByEmail, syncFromFinance, ROLE_NAMES, type Partner, type Role, type User } from '../data/partner'
import { commit } from '../lib/store'

const EMAIL = /^\S+@\S+\.\S+$/

function InsurerForm({ onClose }: { onClose: () => void }) {
  const [f, setF] = useState({ code: '', name: '', email: '' })
  const code = f.code.trim().toUpperCase()
  const duplicate = partners.some(p => p.code === code)
  const ok = !!code && !!f.name.trim() && EMAIL.test(f.email) && !duplicate
  return (<Modal title="Add an insurer" size="sm" onClose={onClose}>
    <form className="form" noValidate onSubmit={e => { e.preventDefault(); if (!ok) return; partners.push({ id: code.toLowerCase() + '-' + partners.length, code, name: f.name.trim(), email: f.email.trim(), status: 'Active', pools: [] }); commit(); toast('Insurer added'); onClose() }}>
      <Field label="Code" required error={duplicate ? 'This code is already used.' : undefined}><input value={f.code} onChange={e => setF({ ...f, code: e.target.value })}/></Field>
      <Field label="Name" required><input value={f.name} onChange={e => setF({ ...f, name: e.target.value })}/></Field>
      <Field label="Contact email" required><input type="email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })}/></Field>
      <button className="btn primary" disabled={!ok}>Add insurer</button>
    </form>
  </Modal>)
}

function PoolForm({ partner, onClose }: { partner: Partner; onClose: () => void }) {
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const fund = code.trim().toUpperCase()
  const duplicate = partners.some(p => p.pools.some(x => x.code === fund))
  const ok = !!fund && !!name.trim() && !duplicate
  return (<Modal title="Add a pool" sub={partner.name} size="sm" onClose={onClose}>
    <form className="form" onSubmit={e => { e.preventDefault(); if (!ok) return; partner.pools.push({ code: fund, name: name.trim(), balance: 0 }); commit(); toast('Pool added'); onClose() }}>
      <Field label="Finance fund code" required error={duplicate ? 'This fund code is already used.' : undefined}><input value={code} onChange={e => setCode(e.target.value)}/></Field>
      <Field label="Pool name" required><input value={name} onChange={e => setName(e.target.value)}/></Field>
      <button className="btn primary" disabled={!ok}>Add pool</button>
    </form>
  </Modal>)
}

export function Partners() {
  const [adding, setAdding] = useState(false)
  const [poolFor, setPoolFor] = useState<Partner | null>(null)
  const [toggling, setToggling] = useState<Partner | null>(null)
  const flip = (p: Partner) => { p.status = p.status === 'Active' ? 'Suspended' : 'Active'; commit(); toast(`${p.name} ${p.status === 'Active' ? 'reactivated' : 'suspended'}`); setToggling(null) }
  return (<>
    <PageHead title="Partners" sub="Insurers, their pools and their users.">
      <button className="btn" onClick={() => toast(syncFromFinance() ? 'Synced: 1 new pool from the finance system' : 'Insurers and pools are already up to date', 'info')}><RefreshCw size={15}/>Sync from finance</button>
      <button className="btn primary" onClick={() => setAdding(true)}><Plus size={15}/>Add insurer</button>
    </PageHead>
    <div className="grid cols-2">{partners.map((p, i) => <Card key={p.id} title={p.name} sub={p.code} action={<Status value={p.status}/>} style={{ animationDelay: `${i * 60}ms` }}>
      <div className="stack">
        <KV items={[['Contact email', p.email], ['Users', users.filter(u => u.partnerId === p.id).length], ['Pools', p.pools.length]]}/>
        <div className="chips">{p.pools.map(x => <span className="pill info" key={x.code}>{x.name} · {x.code}</span>)}{!p.pools.length && <span className="muted small">No pools yet.</span>}</div>
        <div className="cluster"><button className="btn sm" onClick={() => setPoolFor(p)}><Wallet size={13}/>Add pool</button>
          {p.status === 'Active' ? <button className="btn sm danger" onClick={() => setToggling(p)}><PauseCircle size={13}/>Suspend</button> : <button className="btn sm" onClick={() => flip(p)}><PlayCircle size={13}/>Reactivate</button>}</div>
      </div>
    </Card>)}</div>
    {adding && <InsurerForm onClose={() => setAdding(false)}/>}
    {poolFor && <PoolForm partner={poolFor} onClose={() => setPoolFor(null)}/>}
    {toggling && <Modal title={`Suspend ${toggling.name}?`} size="sm" onClose={() => setToggling(null)} footer={<><button className="btn" onClick={() => setToggling(null)}>Cancel</button><button className="btn primary" onClick={() => flip(toggling)}>Suspend insurer</button></>}>
      <p>Its users cannot sign in until the insurer is reactivated.</p></Modal>}
  </>)
}

const INSURER_ROLES: Role[] = ['admin', 'reviewer', 'viewer']

function UserForm({ user, me, onClose }: { user: User | null; me: User; onClose: () => void }) {
  const [email, setEmail] = useState(user?.email || '')
  const [name, setName] = useState(user?.name || '')
  const [roles, setRoles] = useState<Role[]>(user?.roles || [])
  const [partnerId, setPartnerId] = useState(user?.partnerId || '')
  const [status, setStatus] = useState<User['status']>(user?.status || 'Active')
  const self = user?.email === me.email
  const staff = roles.includes('portal')
  const duplicate = !user && !!userByEmail(email.trim())
  const ok = EMAIL.test(email.trim()) && !!name.trim() && roles.length > 0 && (staff || !!partnerId) && !duplicate
  // Company staff and insurer roles cannot be combined.
  const toggle = (r: Role) => setRoles(list => (list.includes(r) ? list.filter(x => x !== r) : r === 'portal' ? ['portal'] : [...list.filter(x => x !== 'portal'), r]))

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    if (!ok) return
    const data = { name: name.trim(), roles, partnerId: staff ? null : partnerId, status }
    if (user) Object.assign(user, data); else users.push({ email: email.trim().toLowerCase(), ...data })
    commit(); toast(user ? 'User updated' : 'User added'); onClose()
  }
  return (<Modal title={user ? 'Edit user' : 'Add a user'} onClose={onClose}>
    <form className="form" noValidate onSubmit={save}>
      <div className="form-grid">
        <Field label="Email" required error={duplicate ? 'A user with this email already exists.' : undefined}><input type="email" value={email} readOnly={!!user} onChange={e => setEmail(e.target.value)}/></Field>
        <Field label="Name" required><input value={name} onChange={e => setName(e.target.value)}/></Field>
      </div>
      <fieldset style={{ border: 0, padding: 0, margin: 0 }}><legend className="field" style={{ marginBottom: 8 }}>Roles</legend>
        <div className="cluster">{([...INSURER_ROLES, 'portal'] as Role[]).map(r => <label className="check" key={r}><input type="checkbox" checked={roles.includes(r)} disabled={self} onChange={() => toggle(r)}/>{ROLE_NAMES[r]}</label>)}</div></fieldset>
      {!staff && <Field label="Insurer" required><Select value={partnerId} onChange={setPartnerId} options={[{ value: '', label: 'Choose an insurer' }, ...partners.map(p => ({ value: p.id, label: p.name }))]}/></Field>}
      {user && !self && <Field label="Status"><Select value={status} onChange={v => setStatus(v as User['status'])} options={['Active', 'Disabled']}/></Field>}
      {self && <Alert>You cannot change your own roles or disable your own account.</Alert>}
      <button className="btn primary" disabled={!ok}>{user ? 'Save changes' : 'Add user'}</button>
      {!user && <p className="muted small">In this demo, new users sign in with the shared demo password.</p>}
    </form>
  </Modal>)
}

export function Users({ me }: { me: User }) {
  const [editing, setEditing] = useState<User | 'new' | null>(null)
  return (<>
    <PageHead title="Users" sub="Insurer users belong to exactly one insurer.">
      <button className="btn primary" onClick={() => setEditing('new')}><UserPlus size={15}/>Add user</button>
    </PageHead>
    <Card flush>
      <DataTable rows={users} rowKey={u => u.email} pageSize={10} columns={[
        { key: 'name', label: 'User', sort: u => u.name, render: u => <><span className="strong">{u.name}</span><span className="sub">{u.email}</span></> },
        { key: 'insurer', label: 'Insurer', render: u => partnerById(u.partnerId)?.name || 'Company staff' },
        { key: 'roles', label: 'Roles', render: u => u.roles.map(r => ROLE_NAMES[r]).join(', ') },
        { key: 'status', label: 'Status', sort: u => u.status, render: u => <Status value={u.status}/> },
        { key: 'edit', label: 'Action', right: true, render: u => <button className="btn sm" onClick={() => setEditing(u)}><Pencil size={13}/>Edit</button> },
      ]}/>
    </Card>
    {editing && <UserForm user={editing === 'new' ? null : editing} me={me} onClose={() => setEditing(null)}/>}
  </>)
}
