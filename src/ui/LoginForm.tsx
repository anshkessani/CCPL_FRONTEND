import { useState, type ReactNode } from 'react'
import { User, Building2 } from 'lucide-react'
import { PasswordField } from './AuthLayout'
import { Alert, Field } from './kit'

type Credentials = { user: string; password: string; code: string }
type Props = {
  userLabel?: string
  /** Demo credentials shown under the form. */
  demo: { user: string; password: string; code?: string }
  /** Return an error message, or an empty string after signing the user in. */
  onSubmit: (values: Credentials) => string
  extra?: (fill: (user: string) => void) => ReactNode
}

export default function LoginForm({ userLabel = 'Username', demo, onSubmit, extra }: Props) {
  const [v, setV] = useState<Credentials>({ user: '', password: '', code: '' })
  const [err, setErr] = useState('')
  const set = (k: keyof Credentials) => (value: string) => { setV(x => ({ ...x, [k]: value })); setErr('') }
  const fill = (user: string) => { setV({ user, password: demo.password, code: demo.code || '' }); setErr('') }

  return (<>
    <form className="form" noValidate onSubmit={e => { e.preventDefault(); setErr(onSubmit({ ...v, user: v.user.trim(), code: v.code.trim() })) }}>
      {demo.code && <Field label="Company code"><span className="input-icon"><Building2 size={16}/><input value={v.code} onChange={e => set('code')(e.target.value)} autoComplete="organization"/></span></Field>}
      <Field label={userLabel}><span className="input-icon"><User size={16}/><input value={v.user} onChange={e => set('user')(e.target.value)} autoComplete="username"/></span></Field>
      <PasswordField value={v.password} onChange={set('password')}/>
      {err && <Alert tone="bad">{err}</Alert>}
      <button type="submit" className="btn primary lg block">Sign In</button>
    </form>
    <div className="demo-box">
      <div>Demo sign-in: {demo.code && <>code <code>{demo.code}</code>, </>}<code>{demo.user}</code> / <code>{demo.password}</code></div>
      <button type="button" className="btn sm" onClick={() => fill(demo.user)}>Fill demo details</button>
      {extra?.(fill)}
    </div>
  </>)
}
