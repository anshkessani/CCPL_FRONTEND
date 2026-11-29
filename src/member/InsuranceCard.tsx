import { useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { ChevronLeft, ChevronRight, Download, QrCode, RotateCcw } from 'lucide-react'
import { member, policies, type Policy } from '../data/member'
import { HELPLINE } from '../data/common'
import { fmtDate, pkr } from '../lib/format'
import { downloadDataUrl } from '../lib/files'
import { toast } from '../ui/kit'

const benefits = (p: Policy): [string, string][] => {
  const money = (v: number | null) => (v === null ? 'NIL' : pkr(v))
  return [
    ['Hospital limit', money(p.cover.hospital)], ['Room limit', p.cover.room === null ? 'NIL' : pkr(p.cover.room) + ' / day'],
    ['Outpatient limit', money(p.cover.opd)], ['Normal delivery', p.cover.normalDelivery || 'NIL'], ['Cesarean', p.cover.cesarean || 'NIL'],
  ]
}
const dependents = (p: Policy) => p.people.filter(x => x.relation !== 'Self')

/** Draws the policy's card onto a canvas and saves it as an image. */
export function saveCard(p: Policy) {
  const c = document.createElement('canvas')
  c.width = 1012; c.height = 720
  const x = c.getContext('2d')!
  const g = x.createLinearGradient(0, 0, 1012, 720)
  g.addColorStop(0, '#05392c'); g.addColorStop(1, '#0f8d75')
  x.fillStyle = g
  x.fillRect(0, 0, 1012, 720)
  const text = (s: string, px: number, py: number, font: string, alpha = 1) => { x.font = font; x.globalAlpha = alpha; x.fillStyle = '#fff'; x.fillText(s, px, py, 920); x.globalAlpha = 1 }
  text('Crescent Care', 46, 74, '700 38px sans-serif')
  text(`${member.insurer} · ${p.type}`, 46, 108, '400 22px sans-serif', .8)
  text(member.name, 46, 180, '700 48px sans-serif')
  text(member.employer, 46, 214, '400 22px sans-serif', .8)
  const rows: [string, string][] = [
    ['Card number', p.cardNo], ['Policy number', p.no], ['National ID', member.cnic], ['Plan', p.plan],
    ['Gender and age', `${member.gender}, ${member.age}`], ['Location', member.location], ['Effective', fmtDate(p.effective)], ['Expiry', fmtDate(p.expiry)],
  ]
  rows.forEach(([k, v], i) => { const cx = 46 + (i % 2) * 480, cy = 272 + Math.floor(i / 2) * 68; text(k, cx, cy, '400 18px sans-serif', .72); text(v, cx, cy + 28, '600 24px sans-serif') })
  text('Covered dependents', 46, 560, '400 18px sans-serif', .72)
  text(dependents(p).map(d => `${d.name} (${d.relation}, ${d.age})`).join('   '), 46, 588, '600 21px sans-serif')
  text(benefits(p).map(([k, v]) => `${k}: ${v}`).join('  |  '), 46, 640, '600 19px sans-serif')
  text('Helpline ' + HELPLINE, 46, 680, '400 18px sans-serif', .8)
  const s = x.createLinearGradient(0, 0, 1012, 0)
  s.addColorStop(0, '#ff6b3d'); s.addColorStop(.5, '#17b87d'); s.addColorStop(1, '#6b7cf0')
  x.fillStyle = s
  x.fillRect(0, 702, 1012, 18)
  downloadDataUrl(`crescent-care-card-${p.no}.png`, c.toDataURL('image/png'))
  toast('Insurance card downloaded')
}

function CardFace({ p, tone, flipped }: { p: Policy; tone: number; flipped: boolean }) {
  const skin = tone % 3 ? `k${tone % 3}` : ''
  return (<div className={'flip' + (flipped ? ' flipped' : '')}><div className="flip-inner">
    <article className={`ins-card ${skin}`} aria-hidden={flipped}>
      <header><div><b>{member.name}</b><small>{member.employer}</small></div><span className="tag">{p.type}</span></header>
      <dl className="kv">
        {([['Card number', p.cardNo], ['National ID', member.cnic], ['Policy number', p.no], ['Effective date', fmtDate(p.effective)], ['Expiry date', fmtDate(p.expiry)],
          ['Gender and age', `${member.gender}, ${member.age}`], ['Plan', p.plan], ['Policy type', p.type], ['Location', member.location]] as [string, string][])
          .map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
      </dl>
      <h5>Family members</h5>
      <div className="fam">{dependents(p).map(d => <span key={d.id}>{d.name} · {d.relation} · {d.age}</span>)}</div>
      <h5>Benefits covered</h5>
      <div className="benefits">{benefits(p).map(([k, v]) => <div key={k}><small>{k}</small><b>{v}</b></div>)}</div>
    </article>
    <div className={`ins-card flip-back ${skin}`} aria-hidden={!flipped}>
      <span className="qr-tile"><QRCodeSVG value={p.cardNo} size={132}/></span>
      <b style={{ fontSize: 18 }}>{p.cardNo}</b>
      <span>Show this card with your national ID at a panel hospital desk.</span>
      <small>24/7 helpline {HELPLINE}</small>
    </div>
  </div></div>)
}

/** All of the member's cards, one after another. */
export default function CardCarousel() {
  const [at, setAt] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const track = useRef<HTMLDivElement>(null)
  const go = (i: number) => {
    const el = track.current
    if (!el) return
    const next = (i + policies.length) % policies.length
    el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' })
    setAt(next); setFlipped(false)
  }
  const onScroll = () => {
    const el = track.current!
    const i = Math.round(el.scrollLeft / el.clientWidth)
    if (Math.abs(el.scrollLeft - i * el.clientWidth) < 2 && i !== at) { setAt(i); setFlipped(false) }
  }
  return (<div className="carousel" aria-roledescription="carousel" aria-label="Insurance cards">
    <div className="carousel-track" ref={track} onScroll={onScroll}>
      {policies.map((p, i) => <div className="carousel-slide" key={p.id} aria-label={`Card ${i + 1} of ${policies.length}`}><CardFace p={p} tone={i} flipped={flipped && at === i}/></div>)}
    </div>
    <div className="carousel-nav">
      <button type="button" className="icon-btn sm" aria-label="Previous card" onClick={() => go(at - 1)}><ChevronLeft size={16}/></button>
      <div className="dots">{policies.map((p, i) => <button key={p.id} type="button" aria-label={`Show ${p.type} card`} aria-current={i === at} className={i === at ? 'on' : ''} onClick={() => go(i)}/>)}</div>
      <button type="button" className="icon-btn sm" aria-label="Next card" onClick={() => go(at + 1)}><ChevronRight size={16}/></button>
      <button type="button" className="btn sm" onClick={() => setFlipped(!flipped)}>{flipped ? <><RotateCcw size={14}/>Card details</> : <><QrCode size={14}/>Show QR</>}</button>
      <button type="button" className="btn sm primary" onClick={() => saveCard(policies[at])}><Download size={14}/>Save card</button>
    </div>
  </div>)
}
