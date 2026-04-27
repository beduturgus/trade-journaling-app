import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { RegimeProvider } from './context/RegimeContext'
import Sidebar from './components/Sidebar'
import RegimeBar from './components/RegimeBar'
import TradeLog from './pages/TradeLog'
import Dashboard from './pages/Dashboard'
import StockAnalysis from './pages/StockAnalysis'
import DataManager from './pages/DataManager'

export default function App() {
  return (
    <RegimeProvider>
      <BrowserRouter>
        <div className="flex h-screen overflow-hidden bg-terminal-bg">
          <Sidebar />
          <div className="flex-1 flex flex-col overflow-hidden">
            <RegimeBar />
            <main className="flex-1 overflow-y-auto">
              <Routes>
                <Route path="/" element={<TradeLog />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/stock-analysis" element={<StockAnalysis />} />
                <Route path="/data" element={<DataManager />} />
              </Routes>
            </main>
          </div>
        </div>
      </BrowserRouter>
    </RegimeProvider>
  )
}
