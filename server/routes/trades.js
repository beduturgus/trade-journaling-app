const express = require('express')
const db = require('../db')

const router = express.Router()

function calcDerived(trade) {
  const { direction, entry_price, exit_price, stop_loss, position_size } = trade

  const risk_per_trade = Math.abs(entry_price - stop_loss) * position_size

  if (exit_price == null) {
    return { risk_per_trade, pnl_dollars: null, pnl_percent: null, r_multiple: null, result: 'Open' }
  }

  const pnl_dollars = direction === 'Short'
    ? (entry_price - exit_price) * position_size
    : (exit_price - entry_price) * position_size

  const pnl_percent = (pnl_dollars / (entry_price * position_size)) * 100
  const r_multiple = risk_per_trade !== 0 ? pnl_dollars / risk_per_trade : 0

  const result = pnl_dollars > 0 ? 'Win' : pnl_dollars < 0 ? 'Loss' : 'Breakeven'

  return { risk_per_trade, pnl_dollars, pnl_percent, r_multiple, result }
}

router.get('/', (req, res) => {
  const { strategy, result, direction, ticker, from_date, to_date } = req.query
  let query = 'SELECT * FROM trades WHERE 1=1'
  const params = []

  if (strategy) { query += ' AND strategy = ?'; params.push(strategy) }
  if (result) { query += ' AND result = ?'; params.push(result) }
  if (direction) { query += ' AND direction = ?'; params.push(direction) }
  if (ticker) { query += ' AND ticker LIKE ?'; params.push(`%${ticker.toUpperCase()}%`) }
  if (from_date) { query += ' AND entry_date >= ?'; params.push(from_date) }
  if (to_date) { query += ' AND entry_date <= ?'; params.push(to_date) }

  query += ' ORDER BY entry_date DESC, id DESC'

  const trades = db.prepare(query).all(...params)
  res.json(trades)
})

router.post('/', (req, res) => {
  const t = req.body
  const derived = calcDerived(t)

  const stmt = db.prepare(`
    INSERT INTO trades (ticker, direction, strategy, entry_date, exit_date, entry_price, exit_price,
      stop_loss, target_price, position_size, risk_per_trade, pnl_dollars, pnl_percent, r_multiple,
      result, trade_grade, followed_plan, notes,
      trade_stage, checklist_data, checklist_score, checklist_tier, go_no_go, override_used, override_justification)
    VALUES (@ticker, @direction, @strategy, @entry_date, @exit_date, @entry_price, @exit_price,
      @stop_loss, @target_price, @position_size, @risk_per_trade, @pnl_dollars, @pnl_percent, @r_multiple,
      @result, @trade_grade, @followed_plan, @notes,
      @trade_stage, @checklist_data, @checklist_score, @checklist_tier, @go_no_go, @override_used, @override_justification)
  `)

  const info = stmt.run({
    ticker: t.ticker.toUpperCase(),
    direction: t.direction,
    strategy: t.strategy || 'EMA Pullback',
    entry_date: t.entry_date,
    exit_date: t.exit_date || null,
    entry_price: t.entry_price,
    exit_price: t.exit_price || null,
    stop_loss: t.stop_loss,
    target_price: t.target_price || null,
    position_size: t.position_size,
    ...derived,
    trade_grade: t.trade_grade || null,
    followed_plan: t.followed_plan ? 1 : 0,
    notes: t.notes || null,
    trade_stage: t.trade_stage || 'live',
    checklist_data: t.checklist_data || null,
    checklist_score: t.checklist_score ?? null,
    checklist_tier: t.checklist_tier || null,
    go_no_go: t.go_no_go || null,
    override_used: t.override_used ? 1 : 0,
    override_justification: t.override_justification || null,
  })

  const created = db.prepare('SELECT * FROM trades WHERE id = ?').get(info.lastInsertRowid)
  res.status(201).json(created)
})

router.put('/:id', (req, res) => {
  const { id } = req.params
  const existing = db.prepare('SELECT * FROM trades WHERE id = ?').get(id)
  if (!existing) return res.status(404).json({ error: 'Trade not found' })

  const t = req.body
  const derived = calcDerived(t)

  db.prepare(`
    UPDATE trades SET
      ticker = @ticker, direction = @direction, strategy = @strategy,
      entry_date = @entry_date, exit_date = @exit_date,
      entry_price = @entry_price, exit_price = @exit_price,
      stop_loss = @stop_loss, target_price = @target_price,
      position_size = @position_size, risk_per_trade = @risk_per_trade,
      pnl_dollars = @pnl_dollars, pnl_percent = @pnl_percent, r_multiple = @r_multiple,
      result = @result, trade_grade = @trade_grade, followed_plan = @followed_plan,
      notes = @notes, updated_at = datetime('now')
    WHERE id = @id
  `).run({
    id,
    ticker: t.ticker.toUpperCase(),
    direction: t.direction,
    strategy: t.strategy || 'EMA Pullback',
    entry_date: t.entry_date,
    exit_date: t.exit_date || null,
    entry_price: t.entry_price,
    exit_price: t.exit_price || null,
    stop_loss: t.stop_loss,
    target_price: t.target_price || null,
    position_size: t.position_size,
    ...derived,
    trade_grade: t.trade_grade || null,
    followed_plan: t.followed_plan ? 1 : 0,
    notes: t.notes || null,
  })

  const updated = db.prepare('SELECT * FROM trades WHERE id = ?').get(id)
  res.json(updated)
})

router.delete('/:id', (req, res) => {
  const { id } = req.params
  const existing = db.prepare('SELECT * FROM trades WHERE id = ?').get(id)
  if (!existing) return res.status(404).json({ error: 'Trade not found' })
  db.prepare('DELETE FROM trades WHERE id = ?').run(id)
  res.json({ success: true })
})

module.exports = router
