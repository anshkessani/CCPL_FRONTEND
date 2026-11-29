import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

const DAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

/** Month calendar with today highlighted. */
export default function Calendar() {
  const today = new Date()
  const [offset, setOffset] = useState(0)
  const month = new Date(today.getFullYear(), today.getMonth() + offset, 1)
  const lead = (month.getDay() + 6) % 7
  const length = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const title = month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
  return (<div className="calendar">
    <header>
      <button type="button" className="icon-btn sm" aria-label="Previous month" onClick={() => setOffset(offset - 1)}><ChevronLeft size={15}/></button>
      <strong aria-live="polite">{title}</strong>
      <button type="button" className="icon-btn sm" aria-label="Next month" onClick={() => setOffset(offset + 1)}><ChevronRight size={15}/></button>
    </header>
    <div className="calendar-grid">
      {DAYS.map(d => <span className="dow" key={d}>{d}</span>)}
      {Array.from({ length: lead }, (_, i) => <span key={'blank' + i}/>)}
      {Array.from({ length }, (_, i) => {
        const isToday = offset === 0 && i + 1 === today.getDate()
        return <span key={i} className={isToday ? 'day today' : 'day'} aria-current={isToday ? 'date' : undefined}>{i + 1}</span>
      })}
    </div>
  </div>)
}
