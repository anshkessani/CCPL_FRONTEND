import { useState } from 'react'
import { Sun, Moon } from 'lucide-react'

export const initTheme = () => {
  let saved: string | null = null
  try { saved = localStorage.getItem('cc_theme') } catch { /* ignore */ }
  document.documentElement.dataset.theme = saved || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme || 'light')
  const dark = theme === 'dark'
  const flip = () => {
    const next = dark ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try { localStorage.setItem('cc_theme', next) } catch { /* ignore */ }
    setTheme(next)
  }
  const label = dark ? 'Switch to light mode' : 'Switch to dark mode'
  return <button type="button" className="icon-btn" aria-label={label} title={label} onClick={flip}>{dark ? <Sun size={18}/> : <Moon size={18}/>}</button>
}
