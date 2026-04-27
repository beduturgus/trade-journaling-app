const express = require('express')
const db = require('../db')

const router = express.Router()

function computeRegime({ spy_above_50, spy_above_200, vix, no_major_event, no_holiday }) {
  if (!spy_above_200 || vix >= 35 || !no_major_event) return 'BLOCKED'
  if (!spy_above_50 || vix >= 25 || !no_holiday) return 'CAUTION'
  return 'NORMAL'
}

// GET today's regime check (or null if not confirmed yet today)
router.get('/', (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0]
    const row = db.prepare(
      'SELECT * FROM regime_checks WHERE date = ? ORDER BY id DESC LIMIT 1'
    ).get(today)
    res.json(row || null)
  } catch (err) {
    console.error('GET /api/regime error:', err)
    res.status(500).json({ error: err.message })
  }
})

// POST — save today's regime check (replaces any existing check for today)
router.post('/', (req, res) => {
  try {
    const { spy_above_50, spy_above_200, vix, no_major_event, no_holiday, notes } = req.body

    if (vix === undefined || vix === null || isNaN(parseFloat(vix))) {
      return res.status(400).json({ error: 'VIX value is required and must be a number' })
    }

    const today = new Date().toISOString().split('T')[0]
    const regime = computeRegime({
      spy_above_50: !!spy_above_50,
      spy_above_200: !!spy_above_200,
      vix: parseFloat(vix),
      no_major_event: !!no_major_event,
      no_holiday: !!no_holiday,
    })

    db.prepare('DELETE FROM regime_checks WHERE date = ?').run(today)

    const info = db.prepare(`
      INSERT INTO regime_checks
        (date, spy_above_50, spy_above_200, vix, no_major_event, no_holiday, regime, notes)
      VALUES
        (@date, @spy_above_50, @spy_above_200, @vix, @no_major_event, @no_holiday, @regime, @notes)
    `).run({
      date: today,
      spy_above_50: spy_above_50 ? 1 : 0,
      spy_above_200: spy_above_200 ? 1 : 0,
      vix: parseFloat(vix),
      no_major_event: no_major_event ? 1 : 0,
      no_holiday: no_holiday ? 1 : 0,
      regime,
      notes: notes || null,
    })

    const created = db.prepare('SELECT * FROM regime_checks WHERE id = ?').get(info.lastInsertRowid)
    res.status(201).json(created)
  } catch (err) {
    console.error('POST /api/regime error:', err)
    res.status(500).json({ error: err.message })
  }
})

module.exports = router
