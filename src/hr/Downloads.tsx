import { Download, FileText } from 'lucide-react'
import { Card, PageHead, toast } from '../ui/kit'
import { downloads } from '../data/hr'
import { downloadPdf } from '../lib/files'

export default function Downloads() {
  return (<>
    <PageHead title="Downloads" sub="Panel lists and claim forms. Files in this demo are samples."/>
    <div className="people">{downloads.map((d, i) => <Card key={d.id} className="person" style={{ animationDelay: `${i * 45}ms` }}>
      <div className="person-head"><span className="tile-icon"><FileText size={20}/></span><div><b>{d.title}</b><small>{d.use}</small></div></div>
      <button className="btn" style={{ marginTop: 'auto' }} aria-label={'Download ' + d.title}
        onClick={() => { downloadPdf(d.id + '.pdf', d.title + ' (sample)', [d.use, '', ...d.lines]); toast(d.title + ' downloaded') }}><Download size={15}/>Download</button>
    </Card>)}</div>
  </>)
}
