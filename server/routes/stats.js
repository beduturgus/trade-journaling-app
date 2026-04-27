const express = require('express')
const db = require('../db')

const router = express.Router()

router.get('/', (req, res) => {
  const { strategy, from_date, to_date } = req.query

  let where = "WHERE result != 'Open' AND result IS NOT NULL"
  const params = []

  if (strategy) { where += ' AND strategy = ?'; params.push(strategy) }
  if (from_date) { where += ' AND entry_date >= ?'; params.push(from_date) }
  if (to_date) { where += ' AND entry_date <= ?'; params.push(to_date) }

  const trades = db.prepare(`SELECT * FROM trades ${where} ORDER BY exit_date ASC, id ASC`).all(...params)

  if (trades.length === 0) {
    return res.json({
      totalTrades: 0, winRate: 0, avgRMultiple: 0, profitFactor: 0,
      totalPnl: 0, avgWin: 0, avgLoss: 0, bestTrade: 0, worstTrade: 0,
      currentWinStreak: 0, currentLossStreak: 0,
      equityCurve: [], monthlyPnl: [], winLossBreakdown: [],
      rMultipleDistribution: [], dayOfWeekStats: [],
    })
  }

  const wins = trades.filter(t => t.result === 'Win')
  const losses = trades.filter(t => t.result === 'Loss')
  const totalTrades = trades.length
  const winRate = (wins.length / totalTrades) * 100

  const grossWins = wins.reduce((s, t) => s + t.pnl_dollars, 0)
  const grossLosses = Math.abs(losses.reduce((s, t) => s + t.pnl_dollars, 0))
  const profitFactor = grossLosses === 0 ? grossWins : grossWins / grossLosses

  const totalPnl = trades.reduce((s, t) => s + t.pnl_dollars, 0)
  const avgWin = wins.length ? grossWins / wins.length : 0
  const avgLoss = losses.length ? -(grossLosses / losses.length) : 0
  const bestTrade = wins.length ? Math.max(...wins.map(t => t.pnl_dollars)) : 0
  const worstTrade = losses.length ? Math.min(...losses.map(t => t.pnl_dollars)) : 0
  const avgRMultiple = trades.reduce((s, t) => s + (t.r_multiple || 0), 0) / totalTrades

  let currentWinStreak = 0
  let currentLossStreak = 0
  for (let i = trades.length - 1; i >= 0; i--) {
    const r = trades[i].result
    if (r === 'Win') {
      if (currentLossStreak === 0) currentWinStreak++
      else break
    } else if (r === 'Loss') {
      if (currentWinStreak === 0) currentLossStreak++
      else break
    } else {
      break
    }
  }

  // Equity curve
  let cumPnl = 0
  const equityCurve = trades.map((t, i) => {
    cumPnl += t.pnl_dollars
    return { tradeNum: i + 1, date: t.exit_date || t.entry_date, cumPnl: Math.round(cumPnl * 100) / 100 }
  })

  // Monthly P&L
  const monthlyMap = {}
  for (const t of trades) {
    const month = (t.exit_date || t.entry_date).slice(0, 7)
    monthlyMap[month] = (monthlyMap[month] || 0) + t.pnl_dollars
  }
  const monthlyPnl = Object.entries(monthlyMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, pnl]) => ({ month, pnl: Math.round(pnl * 100) / 100 }))

  // Win/Loss breakdown
  const winLossBreakdown = [
    { name: 'Win', value: wins.length },
    { name: 'Loss', value: losses.length },
    { name: 'Breakeven', value: trades.filter(t => t.result === 'Breakeven').length },
  ].filter(d => d.value > 0)

  // R-multiple distribution (bins of 0.5)
  const rValues = trades.map(t => t.r_multiple || 0)
  const minR = Math.floor(Math.min(...rValues) * 2) / 2
  const maxR = Math.ceil(Math.max(...rValues) * 2) / 2
  const rBins = {}
  for (let b = minR; b <= maxR; b += 0.5) {
    rBins[b.toFixed(1)] = 0
  }
  for (const r of rValues) {
    const bin = (Math.floor(r * 2) / 2).toFixed(1)
    if (rBins[bin] !== undefined) rBins[bin]++
  }
  const rMultipleDistribution = Object.entries(rBins).map(([r, count]) => ({ r: parseFloat(r), count }))

  // Day of week stats
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const dowMap = {}
  for (const t of trades) {
    const d = new Date(t.entry_date).getDay()
    if (!dowMap[d]) dowMap[d] = { sum: 0, count: 0 }
    dowMap[d].sum += t.pnl_dollars
    dowMap[d].count++
  }
  const dayOfWeekStats = [1, 2, 3, 4, 5].map(d => ({
    day: DOW[d],
    avgPnl: dowMap[d] ? Math.round((dowMap[d].sum / dowMap[d].count) * 100) / 100 : 0,
    count: dowMap[d] ? dowMap[d].count : 0,
  }))

  res.json({
    totalTrades, winRate: Math.round(winRate * 10) / 10,
    avgRMultiple: Math.round(avgRMultiple * 100) / 100,
    profitFactor: Math.round(profitFactor * 100) / 100,
    totalPnl: Math.round(totalPnl * 100) / 100,
    avgWin: Math.round(avgWin * 100) / 100,
    avgLoss: Math.round(avgLoss * 100) / 100,
    bestTrade: Math.round(bestTrade * 100) / 100,
    worstTrade: Math.round(worstTrade * 100) / 100,
    currentWinStreak, currentLossStreak,
    equityCurve, monthlyPnl, winLossBreakdown, rMultipleDistribution, dayOfWeekStats,
  })
})

module.exports = router
