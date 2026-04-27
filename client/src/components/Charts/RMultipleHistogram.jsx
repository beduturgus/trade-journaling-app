import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell, ReferenceLine } from 'recharts'

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  return (
    <div className="bg-terminal-surface border border-terminal-border rounded px-3 py-2 text-xs">
      <div className="text-terminal-muted">Risk multiple: {d.r >= 0 ? '+' : ''}{d.r}×</div>
      <div className="text-white font-semibold">{d.count} trade{d.count !== 1 ? 's' : ''}</div>
    </div>
  )
}

export default function RMultipleHistogram({ data }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#30363d" vertical={false} />
        <XAxis dataKey="r" tick={{ fill: '#8b949e', fontSize: 11 }} tickLine={false} axisLine={false}
          tickFormatter={v => `${v >= 0 ? '+' : ''}${v}×`} />
        <YAxis tick={{ fill: '#8b949e', fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} />
        <ReferenceLine x={0} stroke="#30363d" strokeDasharray="4 4" />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
        <Bar dataKey="count" radius={[3, 3, 0, 0]}>
          {data.map((entry, i) => (
            <Cell key={i} fill={entry.r >= 0 ? '#22c55e' : '#ef4444'} fillOpacity={0.85} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
