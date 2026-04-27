const Database = require('better-sqlite3')
const path = require('path')
const fs = require('fs')

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(__dirname, '../data')
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })

const db = new Database(path.join(DATA_DIR, 'trades.db'))

db.pragma('journal_mode = WAL')

db.exec(`
  CREATE TABLE IF NOT EXISTS trades (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticker TEXT NOT NULL,
    direction TEXT NOT NULL CHECK(direction IN ('Long', 'Short')),
    strategy TEXT DEFAULT 'EMA Pullback',
    entry_date TEXT NOT NULL,
    exit_date TEXT,
    entry_price REAL NOT NULL,
    exit_price REAL,
    stop_loss REAL NOT NULL,
    target_price REAL,
    position_size INTEGER NOT NULL,
    risk_per_trade REAL,
    pnl_dollars REAL,
    pnl_percent REAL,
    r_multiple REAL,
    result TEXT CHECK(result IN ('Win', 'Loss', 'Breakeven', 'Open')),
    trade_grade TEXT CHECK(trade_grade IN ('A', 'B', 'C', 'D')),
    followed_plan INTEGER DEFAULT 1,
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  )
`)

const count = db.prepare('SELECT COUNT(*) as n FROM trades').get()
if (count.n === 0) {
  const insert = db.prepare(`
    INSERT INTO trades (ticker, direction, strategy, entry_date, exit_date, entry_price, exit_price,
      stop_loss, target_price, position_size, risk_per_trade, pnl_dollars, pnl_percent, r_multiple,
      result, trade_grade, followed_plan, notes)
    VALUES (@ticker, @direction, @strategy, @entry_date, @exit_date, @entry_price, @exit_price,
      @stop_loss, @target_price, @position_size, @risk_per_trade, @pnl_dollars, @pnl_percent, @r_multiple,
      @result, @trade_grade, @followed_plan, @notes)
  `)

  const seedTrades = [
    { ticker: 'AAPL', direction: 'Long', strategy: 'EMA Pullback', entry_date: '2026-01-06', exit_date: '2026-01-09', entry_price: 230.50, exit_price: 237.80, stop_loss: 227.00, target_price: 238.00, position_size: 100, risk_per_trade: 350, pnl_dollars: 730, pnl_percent: 3.17, r_multiple: 2.09, result: 'Win', trade_grade: 'A', followed_plan: 1, notes: 'Clean breakout above 20 EMA on daily. Held for 3 days.' },
    { ticker: 'NVDA', direction: 'Long', strategy: 'EMA Pullback', entry_date: '2026-01-08', exit_date: '2026-01-14', entry_price: 138.20, exit_price: 147.50, stop_loss: 134.00, target_price: 148.00, position_size: 80, risk_per_trade: 336, pnl_dollars: 744, pnl_percent: 6.73, r_multiple: 2.21, result: 'Win', trade_grade: 'A', followed_plan: 1, notes: 'Textbook pullback to rising 20 EMA after earnings gap.' },
    { ticker: 'MSFT', direction: 'Long', strategy: 'EMA Pullback', entry_date: '2026-01-10', exit_date: '2026-01-15', entry_price: 430.00, exit_price: 422.50, stop_loss: 424.00, target_price: 444.00, position_size: 30, risk_per_trade: 180, pnl_dollars: -225, pnl_percent: -1.74, r_multiple: -1.25, result: 'Loss', trade_grade: 'C', followed_plan: 0, notes: 'Market rolled over. Did not wait for proper setup.' },
    { ticker: 'AMD', direction: 'Long', strategy: 'EMA Pullback', entry_date: '2026-01-13', exit_date: '2026-01-17', entry_price: 124.50, exit_price: 133.80, stop_loss: 120.00, target_price: 134.00, position_size: 100, risk_per_trade: 450, pnl_dollars: 930, pnl_percent: 7.47, r_multiple: 2.07, result: 'Win', trade_grade: 'B', followed_plan: 1, notes: 'Good entry at EMA support. Almost hit full target.' },
    { ticker: 'TSLA', direction: 'Long', strategy: 'EMA Pullback', entry_date: '2026-01-15', exit_date: '2026-01-22', entry_price: 395.00, exit_price: 382.00, stop_loss: 385.00, target_price: 420.00, position_size: 25, risk_per_trade: 250, pnl_dollars: -325, pnl_percent: -3.29, r_multiple: -1.30, result: 'Loss', trade_grade: 'D', followed_plan: 0, notes: 'Chased the entry. Setup was already extended past EMA.' },
    { ticker: 'AAPL', direction: 'Long', strategy: 'EMA Pullback', entry_date: '2026-01-21', exit_date: '2026-01-24', entry_price: 222.00, exit_price: 229.50, stop_loss: 218.00, target_price: 230.00, position_size: 100, risk_per_trade: 400, pnl_dollars: 750, pnl_percent: 3.38, r_multiple: 1.88, result: 'Win', trade_grade: 'B', followed_plan: 1, notes: 'Second pullback to EMA. Near-perfect execution.' },
    { ticker: 'NVDA', direction: 'Long', strategy: 'EMA Pullback', entry_date: '2026-01-27', exit_date: '2026-01-31', entry_price: 130.00, exit_price: 130.00, stop_loss: 126.00, target_price: 140.00, position_size: 75, risk_per_trade: 300, pnl_dollars: 0, pnl_percent: 0, r_multiple: 0, result: 'Breakeven', trade_grade: 'C', followed_plan: 1, notes: 'Stopped at breakeven after initial move stalled.' },
    { ticker: 'META', direction: 'Long', strategy: 'EMA Pullback', entry_date: '2026-02-03', exit_date: '2026-02-10', entry_price: 710.00, exit_price: 733.00, stop_loss: 698.00, target_price: 735.00, position_size: 15, risk_per_trade: 180, pnl_dollars: 345, pnl_percent: 3.24, r_multiple: 1.92, result: 'Win', trade_grade: 'B', followed_plan: 1, notes: 'Strong trend continuation. Took profit near target.' },
    { ticker: 'MSFT', direction: 'Long', strategy: 'EMA Pullback', entry_date: '2026-02-05', exit_date: '2026-02-12', entry_price: 415.00, exit_price: 428.50, stop_loss: 409.00, target_price: 429.00, position_size: 35, risk_per_trade: 210, pnl_dollars: 472.50, pnl_percent: 3.25, r_multiple: 2.25, result: 'Win', trade_grade: 'A', followed_plan: 1, notes: 'Perfect EMA reclaim after consolidation.' },
    { ticker: 'AMD', direction: 'Long', strategy: 'EMA Pullback', entry_date: '2026-02-11', exit_date: '2026-02-18', entry_price: 115.00, exit_price: 109.00, stop_loss: 110.00, target_price: 126.00, position_size: 100, risk_per_trade: 500, pnl_dollars: -600, pnl_percent: -5.22, r_multiple: -1.20, result: 'Loss', trade_grade: 'D', followed_plan: 0, notes: 'Sector rotation killed the trade. Should have used tighter stop.' },
    { ticker: 'TSLA', direction: 'Long', strategy: 'EMA Pullback', entry_date: '2026-02-19', exit_date: '2026-02-26', entry_price: 370.00, exit_price: 394.00, stop_loss: 360.00, target_price: 395.00, position_size: 30, risk_per_trade: 300, pnl_dollars: 720, pnl_percent: 6.49, r_multiple: 2.40, result: 'Win', trade_grade: 'A', followed_plan: 1, notes: 'Waited for the proper retest. Patience paid off.' },
    { ticker: 'AAPL', direction: 'Long', strategy: 'EMA Pullback', entry_date: '2026-03-03', exit_date: '2026-03-10', entry_price: 235.00, exit_price: 241.50, stop_loss: 231.00, target_price: 243.00, position_size: 80, risk_per_trade: 320, pnl_dollars: 520, pnl_percent: 2.77, r_multiple: 1.63, result: 'Win', trade_grade: 'B', followed_plan: 1, notes: 'Good risk-reward. Exited slightly before target on weakness.' },
    { ticker: 'NVDA', direction: 'Long', strategy: 'EMA Pullback', entry_date: '2026-03-05', exit_date: '2026-03-12', entry_price: 115.00, exit_price: 113.50, stop_loss: 111.00, target_price: 125.00, position_size: 90, risk_per_trade: 360, pnl_dollars: -135, pnl_percent: -1.30, r_multiple: -0.38, result: 'Loss', trade_grade: 'C', followed_plan: 1, notes: 'Stopped out early. Market conditions deteriorated.' },
    { ticker: 'META', direction: 'Long', strategy: 'EMA Pullback', entry_date: '2026-03-10', exit_date: '2026-03-17', entry_price: 695.00, exit_price: 719.50, stop_loss: 685.00, target_price: 720.00, position_size: 15, risk_per_trade: 150, pnl_dollars: 367.50, pnl_percent: 3.53, r_multiple: 2.45, result: 'Win', trade_grade: 'A', followed_plan: 1, notes: 'Near-perfect execution. Hit target on day 7.' },
    { ticker: 'AMD', direction: 'Long', strategy: 'EMA Pullback', entry_date: '2026-03-18', exit_date: null, entry_price: 118.00, exit_price: null, stop_loss: 114.00, target_price: 128.00, position_size: 90, risk_per_trade: 360, pnl_dollars: null, pnl_percent: null, r_multiple: null, result: 'Open', trade_grade: null, followed_plan: 1, notes: 'EMA pullback entry. Watching for continuation.' },
  ]

  const insertMany = db.transaction((trades) => {
    for (const t of trades) insert.run(t)
  })
  insertMany(seedTrades)
}

// Migrations: add checklist columns if they don't exist
const existingCols = db.pragma('table_info(trades)').map(c => c.name)
const migrations = [
  ['trade_stage', "TEXT DEFAULT 'live'"],
  ['checklist_data', 'TEXT'],
  ['checklist_score', 'INTEGER'],
  ['checklist_tier', 'TEXT'],
  ['go_no_go', 'TEXT'],
  ['override_used', 'INTEGER DEFAULT 0'],
  ['override_justification', 'TEXT'],
]
for (const [col, def] of migrations) {
  if (!existingCols.includes(col)) {
    db.exec(`ALTER TABLE trades ADD COLUMN ${col} ${def}`)
  }
}

// Analyzed stocks table
db.exec(`
  CREATE TABLE IF NOT EXISTS analyzed_stocks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticker TEXT NOT NULL,
    date_analyzed TEXT NOT NULL,
    composite_rating REAL,
    eps_rating REAL,
    eps_change_pct REAL,
    avg_eps_growth REAL,
    eps_acceleration_quarters INTEGER,
    sales_growth_pct REAL,
    roe REAL,
    smr_rating TEXT,
    new_product INTEGER,
    top_rated_in_group INTEGER,
    industry_group_rank INTEGER,
    fund_ownership_quarters INTEGER,
    acc_dist_rating TEXT,
    rs_rating REAL,
    share_price REAL,
    avg_daily_volume REAL,
    score INTEGER NOT NULL DEFAULT 0,
    total_criteria INTEGER NOT NULL DEFAULT 16,
    grade TEXT CHECK(grade IN ('A', 'B', 'C', 'D')),
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )
`)

// Migrations for analyzed_stocks
const analyzedCols = db.pragma('table_info(analyzed_stocks)').map(c => c.name)
if (!analyzedCols.includes('analysis_data')) {
  db.exec('ALTER TABLE analyzed_stocks ADD COLUMN analysis_data TEXT')
}

// Regime checks table
db.exec(`
  CREATE TABLE IF NOT EXISTS regime_checks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    spy_above_50 INTEGER NOT NULL,
    spy_above_200 INTEGER NOT NULL,
    vix REAL NOT NULL,
    no_major_event INTEGER NOT NULL,
    no_holiday INTEGER NOT NULL,
    regime TEXT NOT NULL CHECK(regime IN ('NORMAL', 'CAUTION', 'BLOCKED')),
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )
`)

module.exports = db
