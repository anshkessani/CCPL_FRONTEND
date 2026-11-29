import { Phone } from 'lucide-react'
import { Modal } from './kit'
import { HELPLINE } from '../data/common'

export default function SupportModal({ onClose }: { onClose: () => void }) {
  return (<Modal title="Support" sub="We are here around the clock" size="sm" onClose={onClose}>
    <div className="stack">
      <p>Call the Crescent Care helpline for help with signing in, your cover or a claim. It is open 24 hours a day.</p>
      <a className="btn primary lg" href={'tel:' + HELPLINE.replace(/\s/g, '')}><Phone size={16}/>{HELPLINE}</a>
    </div>
  </Modal>)
}
