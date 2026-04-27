import { useState, useRef } from 'react'

function Section({ title, description, children }) {
  return (
    <div className="bg-terminal-surface border border-terminal-border rounded-lg p-5">
      <div className="mb-4">
        <div className="text-sm font-semibold text-white">{title}</div>
        <div className="text-xs text-terminal-muted mt-0.5">{description}</div>
      </div>
      {children}
    </div>
  )
}

function ResultBadge({ result }) {
  if (!result) return null
  const hasErrors = result.errors && result.errors.length > 0
  return (
    <div className="mt-3 rounded border p-3 text-xs space-y-1 border-terminal-border bg-terminal-bg">
      <div className="flex gap-4">
        <span className="text-profit font-medium">{result.inserted} inserted</span>
        {result.skipped > 0 && (
          <span className="text-loss font-medium">{result.skipped} skipped</span>
        )}
      </div>
      {hasErrors && (
        <div className="mt-2 space-y-0.5">
          {result.errors.slice(0, 5).map((e, i) => (
            <div key={i} className="text-terminal-muted truncate">{e}</div>
          ))}
          {result.errors.length > 5 && (
            <div className="text-terminal-muted">…and {result.errors.length - 5} more</div>
          )}
        </div>
      )}
    </div>
  )
}

function ExportCard({ label, endpoint, fileLabel }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-terminal-border last:border-0">
      <div>
        <div className="text-sm text-white">{label}</div>
        <div className="text-xs text-terminal-muted mt-0.5">{fileLabel}</div>
      </div>
      <a
        href={endpoint}
        className="flex items-center gap-1.5 px-3 py-1.5 bg-accent/10 hover:bg-accent/20
          text-accent text-xs font-medium rounded border border-accent/20
          hover:border-accent/40 transition-colors"
      >
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
        </svg>
        Download
      </a>
    </div>
  )
}

// Generic import card — handles both CSV ({ csv: text }) and JSON ({ data: array })
function ImportCard({ label, endpoint, fileLabel, accept, parseFile }) {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const fileRef = useRef()

  async function handleFile(e) {
    const file = e.target.files[0]
    if (!file) return
    setLoading(true)
    setResult(null)
    try {
      const text = await file.text()
      const body = parseFile(text)
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Import failed')
      setResult(data)
    } catch (err) {
      setResult({ inserted: 0, skipped: 0, errors: [err.message] })
    } finally {
      setLoading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className="py-3 border-b border-terminal-border last:border-0">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm text-white">{label}</div>
          <div className="text-xs text-terminal-muted mt-0.5">{fileLabel}</div>
        </div>
        <label className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded
          border transition-colors cursor-pointer
          ${loading
            ? 'opacity-50 cursor-not-allowed bg-terminal-bg border-terminal-border text-terminal-muted'
            : 'bg-white/5 hover:bg-white/10 text-white border-terminal-border hover:border-white/20'
          }`}>
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
          </svg>
          {loading ? 'Importing…' : 'Choose file'}
          <input
            ref={fileRef}
            type="file"
            accept={accept}
            className="hidden"
            disabled={loading}
            onChange={handleFile}
          />
        </label>
      </div>
      <ResultBadge result={result} />
    </div>
  )
}

export default function DataManager() {
  return (
    <div className="p-6 max-w-2xl">
      <div className="mb-6">
        <h1 className="text-base font-semibold text-white">Data Manager</h1>
        <p className="text-xs text-terminal-muted mt-0.5">
          Export your data as JSON to back it up or migrate to another environment, then import it back.
        </p>
      </div>

      <div className="space-y-4">
        {/* Export */}
        <Section
          title="Export"
          description="Download all records as JSON files. Use these to back up or migrate to another environment."
        >
          <ExportCard
            label="Trades"
            fileLabel=".json"
            endpoint="/api/data/trades"
          />
          <ExportCard
            label="Stock Analyses"
            fileLabel=".json"
            endpoint="/api/data/analyzed-stocks"
          />
        </Section>

        {/* Import */}
        <Section
          title="Import"
          description="Import JSON files exported from this app. Rows are always inserted as new entries."
        >
          <ImportCard
            label="Trades"
            fileLabel=".json"
            endpoint="/api/data/trades"
            accept=".json,application/json"
            parseFile={text => ({ data: JSON.parse(text) })}
          />
          <ImportCard
            label="Stock Analyses"
            fileLabel=".json"
            endpoint="/api/data/analyzed-stocks"
            accept=".json,application/json"
            parseFile={text => ({ data: JSON.parse(text) })}
          />
        </Section>

        <div className="text-xs text-terminal-muted bg-terminal-surface border border-terminal-border rounded-lg px-4 py-3">
          <span className="text-white font-medium">Note: </span>
          Import always adds new rows — it does not update or deduplicate existing records.
          Clear the existing records first if you want a clean replacement.
        </div>
      </div>
    </div>
  )
}
