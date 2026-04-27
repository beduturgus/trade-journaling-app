const express = require('express')
const cors = require('cors')
const path = require('path')
const tradesRouter = require('./routes/trades')
const statsRouter = require('./routes/stats')
const riskContextRouter = require('./routes/riskContext')
const regimeRouter = require('./routes/regime')
const analyzedStocksRouter = require('./routes/analyzed-stocks')
const dataRouter = require('./routes/data')

const app = express()
const PORT = process.env.PORT || 5000
const IS_PROD = process.env.NODE_ENV === 'production'

app.use(cors())
app.use(express.json())

app.use('/api/trades', tradesRouter)
app.use('/api/stats', statsRouter)
app.use('/api/risk-context', riskContextRouter)
app.use('/api/regime', regimeRouter)
app.use('/api/analyzed-stocks', analyzedStocksRouter)
app.use('/api/data', dataRouter)

// In production, serve the built React app
if (IS_PROD) {
  const clientDist = path.join(__dirname, '../client/dist')
  app.use(express.static(clientDist))
  app.get('*', (req, res) => res.sendFile(path.join(clientDist, 'index.html')))
}

app.listen(PORT, () => {
  console.log(`Trade Journal server running on port ${PORT} (${IS_PROD ? 'production' : 'development'})`)
})
