export default function StatCard({ label, value, color, sub }) {
  const colorMap = {
    profit: 'text-profit',
    loss: 'text-loss',
    accent: 'text-accent',
    breakeven: 'text-breakeven',
    white: 'text-white',
  }
  const cls = colorMap[color] || 'text-white'

  return (
    <div className="bg-terminal-surface border border-terminal-border rounded-lg px-4 py-3">
      <div className="text-xs text-terminal-muted mb-1">{label}</div>
      <div className={`text-lg font-semibold ${cls}`}>{value}</div>
      {sub && <div className="text-xs text-terminal-muted mt-0.5">{sub}</div>}
    </div>
  )
}
