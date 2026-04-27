import { createContext, useContext, useState, useEffect, useCallback } from 'react'

const RegimeContext = createContext(null)

export function RegimeProvider({ children }) {
  const [regime, setRegime] = useState(undefined) // undefined = loading, null = not confirmed
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(() => {
    setLoading(true)
    fetch('/api/regime')
      .then(r => r.json())
      .then(data => {
        setRegime(data)
        setLoading(false)
      })
      .catch(() => {
        setRegime(null)
        setLoading(false)
      })
  }, [])

  useEffect(() => { refresh() }, [refresh])

  const today = new Date().toISOString().split('T')[0]
  const isToday = regime?.date === today
  const isStale = regime && !isToday

  return (
    <RegimeContext.Provider value={{ regime, loading, refresh, isToday, isStale }}>
      {children}
    </RegimeContext.Provider>
  )
}

export function useRegime() {
  return useContext(RegimeContext)
}
