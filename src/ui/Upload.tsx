import { useState } from 'react'
import { UploadCloud, FileText, X } from 'lucide-react'

export default function Upload({ files, setFiles, label = 'Add your files' }: { files: File[]; setFiles: (f: File[]) => void; label?: string }) {
  const [over, setOver] = useState(false)
  const add = (list: FileList | null) => { if (list) setFiles([...files, ...Array.from(list)]) }
  return (<div className="stack" style={{ gap: 8 }}>
    <label className={'dropzone' + (over ? ' over' : '')} onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
      onDrop={e => { e.preventDefault(); setOver(false); add(e.dataTransfer.files) }}>
      <UploadCloud size={26}/><b>{label}</b><small>Drag files here or click to choose. Photos and PDFs are fine.</small>
      <input className="sr-only" type="file" multiple accept="image/*,.pdf" onChange={e => { add(e.target.files); e.target.value = '' }}/>
    </label>
    {files.map((f, i) => <div className="file-row" key={f.name + i}><FileText size={15}/><span className="name">{f.name}</span><span className="muted small">{Math.max(1, Math.round(f.size / 1024))} KB</span>
      <button type="button" className="icon-btn sm" aria-label={'Remove ' + f.name} onClick={() => setFiles(files.filter((_, j) => j !== i))}><X size={13}/></button></div>)}
  </div>)
}
