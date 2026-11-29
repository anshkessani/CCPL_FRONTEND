/* Client-side file generation. Every download is built in the browser from demo data. */
function saveUrl(name: string, url: string) {
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
}

function saveBlob(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  saveUrl(name, url)
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}

export const downloadDataUrl = saveUrl

export function downloadCsv(name: string, header: string[], rows: (string | number)[][]) {
  // Quote every cell, and stop spreadsheet apps from treating typed text as a formula.
  const cell = (v: string | number) => {
    const s = typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : String(v)
    return '"' + s.replace(/"/g, '""') + '"'
  }
  const text = [header, ...rows].map(r => r.map(cell).join(',')).join('\r\n')
  saveBlob(name, new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' }))
}

/** Builds a small single-page PDF with a title and lines of text. */
export function downloadPdf(name: string, title: string, lines: string[]) {
  const esc = (s: string) => s.replace(/[^\x20-\x7e]/g, '-').replace(/([\\()])/g, '\\$1')
  const body = [
    '0.04 0.50 0.37 rg 0 800 595 42 re f',
    'BT /F2 14 Tf 1 1 1 rg 50 815 Td (Crescent Care) Tj ET',
    `BT /F2 18 Tf 0.05 0.07 0.15 rg 50 760 Td (${esc(title)}) Tj ET`,
    ...lines.slice(0, 40).map((l, i) => `BT /F1 11 Tf 0.2 0.24 0.35 rg 50 ${725 - i * 17} Td (${esc(l)}) Tj ET`),
  ].join('\n')
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>',
    `<< /Length ${body.length} >>\nstream\n${body}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
  ]
  let pdf = '%PDF-1.4\n'
  const offsets: number[] = []
  objects.forEach((o, i) => { offsets.push(pdf.length); pdf += `${i + 1} 0 obj\n${o}\nendobj\n` })
  const xref = pdf.length
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n` + offsets.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
  saveBlob(name, new Blob([pdf], { type: 'application/pdf' }))
}
