const express = require('express')
const db = require('../db')

const router = express.Router()

router.get('/', (req, res) => {
  const today = new Date().toISOString().split('T')[0]

  const now = new Date()
  const dow = now.getDay() || 7
  const monday = new Date(now)
  monday.setDate(now.getDate() - (dow - 1))
  const weekStart = monday.toISOString().split('T')[0]

  const openPositions = db.prepare(
    "SELECT COUNT(*) as n FROM trades WHERE result = 'Open' AND (go_no_go IS NULL OR go_no_go NOT IN ('SKIPPED'))"
  ).get().n

  const todayPnl = db.prepare(
    "SELECT COALESCE(SUM(pnl_dollars), 0) as total FROM trades WHERE exit_date = ? AND pnl_dollars IS NOT NULL"
  ).get(today).total

  const weeklyPnl = db.prepare(
    "SELECT COALESCE(SUM(pnl_dollars), 0) as total FROM trades WHERE exit_date >= ? AND pnl_dollars IS NOT NULL"
  ).get(weekStart).total

  const closedTrades = db.prepare(
    "SELECT pnl_dollars FROM trades WHERE result != 'Open' AND pnl_dollars IS NOT NULL ORDER BY exit_date ASC, id ASC"
  ).all()

  let cumPnl = 0
  let peakCumPnl = 0
  for (const t of closedTrades) {
    cumPnl += t.pnl_dollars
    if (cumPnl > peakCumPnl) peakCumPnl = cumPnl
  }

  res.json({
    openPositions,
    todayPnl: Math.round(todayPnl * 100) / 100,
    weeklyPnl: Math.round(weeklyPnl * 100) / 100,
    peakCumPnl: Math.round(peakCumPnl * 100) / 100,
    currentCumPnl: Math.round(cumPnl * 100) / 100,
  })
})

module.exports = router
