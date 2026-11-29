import { useEffect, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, ChevronDown, ArrowUp, ArrowDown, ArrowUpDown, SlidersHorizontal, SearchX } from 'lucide-react'
import { Empty } from './kit'

export type Column<T> = {
  key: string
  label: string
  render: (row: T, index: number) => ReactNode
  /** Provide to make the column sortable. */
  sort?: (row: T) => string | number
  right?: boolean
}

type Props<T> = {
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string
  pageSize?: number
  emptyTitle?: string
  emptyText?: string
  /** Total row cells, one per column. */
  footer?: ReactNode[]
  selected?: Set<string>
  onSelect?: (next: Set<string>) => void
  canSelect?: (row: T) => boolean
  /** Rows sharing a group label get a heading row above them. */
  groupBy?: (row: T) => string
  /** Wide tables scroll sideways instead of stacking on small screens. */
  dense?: boolean
  defaultSort?: { key: string; desc?: boolean }
}

export default function DataTable<T>({ columns, rows, rowKey, pageSize = 8, emptyTitle = 'Nothing to show', emptyText = 'Try changing or clearing the filters.', footer, selected, onSelect, canSelect, groupBy, dense, defaultSort }: Props<T>) {
  const [page, setPage] = useState(0)
  const [sort, setSort] = useState(defaultSort)
  useEffect(() => setPage(0), [rows.length])

  const col = sort && columns.find(c => c.key === sort.key)
  const sorted = col?.sort ? [...rows].sort((a, b) => {
    const x = col.sort!(a), y = col.sort!(b)
    const order = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))
    return order * (sort!.desc ? -1 : 1)
  }) : rows

  const pages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const at = Math.min(page, pages - 1)
  const visible = sorted.slice(at * pageSize, (at + 1) * pageSize)

  const selectable = !!(selected && onSelect)
  const pickable = selectable ? sorted.filter(r => !canSelect || canSelect(r)) : []
  const allOn = pickable.length > 0 && pickable.every(r => selected!.has(rowKey(r)))
  const toggle = (id: string) => { const n = new Set(selected); if (n.has(id)) n.delete(id); else n.add(id); onSelect!(n) }
  const toggleAll = () => { const n = new Set(selected); pickable.forEach(r => { if (allOn) n.delete(rowKey(r)); else n.add(rowKey(r)) }); onSelect!(n) }

  if (!rows.length) return <Empty title={emptyTitle} text={emptyText} icon={SearchX}/>

  const span = columns.length + (selectable ? 1 : 0)
  let lastGroup = ''
  return (<>
    <div className="table-wrap"><table className={`table ${dense ? 'dense' : 'stackable'}`}>
      <thead><tr>
        {selectable && <th style={{ width: 36 }}><input type="checkbox" aria-label="Select all" checked={allOn} onChange={toggleAll} disabled={!pickable.length}/></th>}
        {columns.map(c => <th key={c.key} className={c.right ? 'r' : ''} aria-sort={sort?.key === c.key ? (sort.desc ? 'descending' : 'ascending') : undefined}>
          {c.sort
            ? <button type="button" onClick={() => setSort({ key: c.key, desc: sort?.key === c.key ? !sort.desc : false })}>{c.label}{sort?.key === c.key ? (sort.desc ? <ArrowDown size={12}/> : <ArrowUp size={12}/>) : <ArrowUpDown size={11} opacity={.5}/>}</button>
            : c.label}</th>)}
      </tr></thead>
      <tbody>{visible.flatMap((row, i) => {
        const id = rowKey(row)
        const group = groupBy?.(row)
        const out: ReactNode[] = []
        if (group && group !== lastGroup) { lastGroup = group; out.push(<tr className="group" key={'group-' + group}><td colSpan={span}>{group}</td></tr>) }
        out.push(<tr key={id} className={selected?.has(id) ? 'selected' : ''}>
          {selectable && <td data-label="Select">{(!canSelect || canSelect(row)) && <input type="checkbox" aria-label={'Select ' + id} checked={selected!.has(id)} onChange={() => toggle(id)}/>}</td>}
          {columns.map(c => <td key={c.key} data-label={c.label} className={c.right ? 'r' : ''}>{c.render(row, at * pageSize + i)}</td>)}
        </tr>)
        return out
      })}</tbody>
      {footer && <tfoot><tr>{footer.map((f, i) => <td key={i} data-label={columns[i]?.label} className={columns[i]?.right ? 'r' : ''}>{f}</td>)}</tr></tfoot>}
    </table></div>
    <div className="pager">
      <span>Showing {at * pageSize + 1}–{Math.min(sorted.length, (at + 1) * pageSize)} of {sorted.length}</span>
      {pages > 1 && <div className="cluster">
        <button type="button" className="btn sm" disabled={at === 0} onClick={() => setPage(at - 1)}><ChevronLeft size={14}/>Previous</button>
        <span className="num">Page {at + 1} of {pages}</span>
        <button type="button" className="btn sm" disabled={at >= pages - 1} onClick={() => setPage(at + 1)}>Next<ChevronRight size={14}/></button>
      </div>}
    </div>
  </>)
}

/** Collapsible filter area. With onApply it behaves as a form with an Apply button. */
export function Filters({ children, active, onClear, onApply, defaultOpen = false }: { children: ReactNode; active: number; onClear: () => void; onApply?: () => void; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  return (<div className="filters">
    <button type="button" className="filters-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
      <SlidersHorizontal size={15}/>Filters{active > 0 && <span className="pill info">{active} active</span>}<ChevronDown size={16} className="chev"/></button>
    {open && <form className="filters-body" onSubmit={e => { e.preventDefault(); onApply?.() }}>
      <div className="form-grid">{children}</div>
      <div className="filters-actions">
        <button type="button" className="btn sm" onClick={onClear}>Clear Filters</button>
        {onApply && <button type="submit" className="btn sm primary">Apply Filters</button>}
      </div></form>}
  </div>)
}

/** Draft and applied copies of a filter object. Typing applies at once unless `manual` is set. */
export function useFilters<F extends Record<string, string>>(empty: F, manual = false) {
  const [draft, setDraft] = useState<F>(empty)
  const [applied, setApplied] = useState<F>(empty)
  const set = (k: keyof F) => (v: string) => { setDraft(d => ({ ...d, [k]: v })); if (!manual) setApplied(d => ({ ...d, [k]: v })) }
  const clear = () => { setDraft(empty); setApplied(empty) }
  const apply = () => setApplied(draft)
  const active = Object.keys(empty).filter(k => applied[k] !== empty[k]).length
  return { draft, applied, set, clear, apply, active }
}
