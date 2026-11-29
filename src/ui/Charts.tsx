import type { ReactNode, ReactElement } from 'react'
import { ResponsiveContainer, BarChart, Bar, LineChart, Line, AreaChart, Area, PieChart, Pie, Cell, ComposedChart, XAxis, YAxis, Tooltip, Legend, CartesianGrid } from 'recharts'
import { short } from '../lib/format'
import { Card } from './kit'

export const PALETTE = ['var(--c1)', 'var(--c3)', 'var(--c2)', 'var(--c4)', 'var(--c5)', 'var(--c6)']
type Fmt = (v: number) => string
type Row = Record<string, string | number>

const tick = { fontSize: 11.5, fill: 'var(--muted)', fontWeight: 600 }
const axis = { tick, axisLine: false, tickLine: false } as const
const grid = <CartesianGrid strokeDasharray="3 4" stroke="var(--line)" vertical={false}/>
const legend = <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, fontWeight: 600 }}/>
const tooltipLook = {
  cursor: { fill: 'var(--surface-3)', opacity: .5 },
  contentStyle: { background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 12, boxShadow: 'var(--sh-3)', fontSize: 12.5, fontWeight: 600 },
  labelStyle: { color: 'var(--muted)' },
  itemStyle: { color: 'var(--ink)' },
}
const tooltip = (fmt?: Fmt) => <Tooltip {...tooltipLook} formatter={(v: any) => (fmt ? fmt(Number(v)) : v)}/>

export function ChartCard({ title, sub, action, height = 230, children }: { title: string; sub?: string; action?: ReactNode; height?: number; children: ReactElement }) {
  return <Card title={title} sub={sub} action={action}><div style={{ height }}><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div></Card>
}

/* These return Recharts elements to render inside <ChartCard>. They are plain functions
   because ResponsiveContainer must receive the chart element itself in order to size it. */
export function bars(data: Row[], o: { x?: string; keys?: string[]; fmt?: Fmt; horizontal?: boolean; stack?: boolean; color?: string; labelWidth?: number } = {}) {
  const { x = 'n', keys = ['v'], fmt, horizontal, stack, color = 'var(--acc)', labelWidth = 120 } = o
  return (<BarChart data={data} layout={horizontal ? 'vertical' : 'horizontal'} margin={{ left: horizontal ? 0 : -8, right: 10, top: 4 }}>
    {!horizontal && grid}
    {horizontal ? <XAxis type="number" {...axis} tickFormatter={short}/> : <XAxis dataKey={x} {...axis} interval="preserveStartEnd"/>}
    {horizontal ? <YAxis type="category" dataKey={x} width={labelWidth} {...axis}/> : <YAxis {...axis} tickFormatter={short}/>}
    {tooltip(fmt)}{keys.length > 1 && legend}
    {keys.map((k, i) => <Bar key={k} dataKey={k} name={k === 'v' ? 'Value' : k} stackId={stack ? 's' : undefined} maxBarSize={34} fill={keys.length > 1 ? PALETTE[i % PALETTE.length] : color} radius={stack ? 0 : horizontal ? [0, 7, 7, 0] : [7, 7, 0, 0]}/>)}
  </BarChart>)
}

export function donut(data: Row[], fmt?: Fmt) {
  return (<PieChart>
    <Pie data={data} dataKey="v" nameKey="n" innerRadius="56%" outerRadius="84%" paddingAngle={3} cornerRadius={5} stroke="none">
      {data.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]}/>)}</Pie>
    {tooltip(fmt)}{legend}
  </PieChart>)
}

export function trend(data: Row[], o: { x?: string; keys?: string[]; fmt?: Fmt; area?: boolean; domain?: [number, number]; color?: string } = {}) {
  const { x = 'm', keys = ['v'], fmt, area, domain, color = 'var(--acc)' } = o
  const stroke = (i: number) => (keys.length > 1 ? PALETTE[i % PALETTE.length] : color)
  const shared = <>{grid}<XAxis dataKey={x} {...axis} interval="preserveStartEnd"/><YAxis {...axis} tickFormatter={short} domain={domain}/>{tooltip(fmt)}{keys.length > 1 && legend}</>
  const margin = { left: -8, right: 10, top: 4 }
  return area
    ? <AreaChart data={data} margin={margin}>{shared}{keys.map((k, i) => <Area key={k} type="monotone" dataKey={k} name={k === 'v' ? 'Value' : k} stroke={stroke(i)} fill={stroke(i)} fillOpacity={.14} strokeWidth={2.5}/>)}</AreaChart>
    : <LineChart data={data} margin={margin}>{shared}{keys.map((k, i) => <Line key={k} type="monotone" dataKey={k} name={k === 'v' ? 'Value' : k} stroke={stroke(i)} strokeWidth={2.8} dot={{ r: 3 }} activeDot={{ r: 5 }}/>)}</LineChart>
}

/** Bars on the left axis and a line on the right axis, for two measures of different size. */
export function combo(data: Row[], o: { bar: string; line: string; barFmt?: Fmt; x?: string }) {
  const { bar, line, barFmt, x = 'm' } = o
  return (<ComposedChart data={data} margin={{ left: -8, right: -14, top: 4 }}>
    {grid}<XAxis dataKey={x} {...axis} interval="preserveStartEnd"/>
    <YAxis yAxisId="l" {...axis} tickFormatter={short}/><YAxis yAxisId="r" orientation="right" {...axis} allowDecimals={false}/>
    <Tooltip {...tooltipLook} formatter={(v: any, name: any) => (name === bar && barFmt ? barFmt(Number(v)) : v)}/>
    {legend}
    <Bar yAxisId="l" dataKey={bar} fill="var(--acc)" radius={[7, 7, 0, 0]} maxBarSize={30}/>
    <Line yAxisId="r" type="monotone" dataKey={line} stroke="var(--c2)" strokeWidth={2.8} dot={{ r: 3 }}/>
  </ComposedChart>)
}
