import { commit } from './store'

/* Demo-only sign-in state, kept for the life of the browser tab. */
export type PortalKey = 'member' | 'hr' | 'provider' | 'partner'
const key = (p: PortalKey) => `cc_session_${p}`

export const getSession = (p: PortalKey): string | null => {
  try { return sessionStorage.getItem(key(p)) } catch { return null }
}
export const setSession = (p: PortalKey, who: string) => {
  try { sessionStorage.setItem(key(p), who) } catch { /* storage blocked */ }
  commit()
}
export const clearSession = (p: PortalKey) => {
  try { sessionStorage.removeItem(key(p)) } catch { /* storage blocked */ }
  commit()
}
