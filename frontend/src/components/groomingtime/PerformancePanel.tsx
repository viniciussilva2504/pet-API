import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BarChart3, Table2 } from 'lucide-react'
import { getGtPerformance } from '../../api/groomingtime'
import type { GtPerformanceMonthly } from '../../types'

type RangePreset = '30' | '90' | '182' | '365'
type Metric = 'count' | 'revenue'

const RANGE_OPTIONS: { key: RangePreset; label: string }[] = [
  { key: '30', label: '30 dias' },
  { key: '90', label: '90 dias' },
  { key: '182', label: '6 meses' },
  { key: '365', label: '12 meses' },
]

function isoDaysAgo(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return d.toISOString().slice(0, 10)
}

function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('pt-PT', { month: 'short', year: '2-digit' }).replace('.', '')
}

function monthLabelFull(month: string): string {
  const [y, m] = month.split('-').map(Number)
  const label = new Date(y, m - 1, 1).toLocaleDateString('pt-PT', { month: 'long', year: 'numeric' })
  return label.charAt(0).toUpperCase() + label.slice(1)
}

function niceMax(value: number): number {
  if (value <= 0) return 1
  const magnitude = Math.pow(10, Math.floor(Math.log10(value)))
  const residual = value / magnitude
  const step = residual <= 1 ? 1 : residual <= 2 ? 2 : residual <= 5 ? 5 : 10
  return step * magnitude
}

function currency(v: number): string {
  return v.toLocaleString('pt-PT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
}

/** Gráfico de barras mensal — série única (sem legenda), rótulos diretos só no
 * extremo e no mês mais recente, tooltip por barra, e uma vista em tabela
 * equivalente (o par de acessibilidade do gráfico). */
function MonthlyChart({ data, metric }: { data: GtPerformanceMonthly[]; metric: Metric }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)
  const [showTable, setShowTable] = useState(false)

  const values = data.map((d) => (metric === 'count' ? d.count : Number(d.revenue)))
  const maxVal = niceMax(Math.max(1, ...values))
  const maxIdx = values.indexOf(Math.max(...values))

  const width = 720
  const height = 220
  const padLeft = 40
  const padRight = 8
  const padTop = 26
  const padBottom = 28
  const plotW = width - padLeft - padRight
  const plotH = height - padTop - padBottom

  const n = Math.max(data.length, 1)
  const band = plotW / n
  const barW = Math.min(24, band * 0.55)

  const yFor = (v: number) => padTop + plotH - (v / maxVal) * plotH
  const fmtTick = (v: number) => (metric === 'count' ? Math.round(v).toString() : currency(v))

  if (data.length === 0) {
    return <div className="card p-10 text-center text-sm text-ink-300">Sem atendimentos concluídos no período selecionado.</div>
  }

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-ink-900 text-sm">
          {metric === 'count' ? 'Atendimentos por mês' : 'Faturamento por mês'}
        </h3>
        <button
          onClick={() => setShowTable((s) => !s)}
          className="flex items-center gap-1.5 text-xs text-ink-500 hover:text-ink-900 transition-colors"
        >
          {showTable ? <BarChart3 size={13} /> : <Table2 size={13} />}
          {showTable ? 'Ver gráfico' : 'Ver tabela'}
        </button>
      </div>

      {showTable ? (
        <div className="overflow-x-auto">
          <table className="table-auto w-full">
            <thead>
              <tr>
                <th>Mês</th>
                <th className="text-right">Atendimentos</th>
                <th className="text-right">Faturamento</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.month}>
                  <td className="font-medium text-ink-900">{monthLabelFull(d.month)}</td>
                  <td className="text-right tabular-nums">{d.count}</td>
                  <td className="text-right tabular-nums">{currency(Number(d.revenue))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="relative">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ maxHeight: 260 }}>
            {/* Gridlines */}
            {[0, 0.5, 1].map((t) => {
              const v = maxVal * t
              const y = yFor(v)
              return (
                <g key={t}>
                  <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="#F2F2F2" strokeWidth={1} />
                  <text x={padLeft - 8} y={y} textAnchor="end" dominantBaseline="middle" fontSize={10} fill="#666666">
                    {fmtTick(v)}
                  </text>
                </g>
              )
            })}

            {/* Bars */}
            {data.map((d, i) => {
              const v = metric === 'count' ? d.count : Number(d.revenue)
              const x = padLeft + i * band + (band - barW) / 2
              const y = yFor(v)
              const h = Math.max(0, padTop + plotH - y)
              const hovered = hoverIdx === i
              const showDirectLabel = i === maxIdx || i === data.length - 1
              return (
                <g key={d.month}>
                  <rect
                    x={x}
                    y={h === 0 ? padTop + plotH - 1 : y}
                    width={barW}
                    height={Math.max(1, h)}
                    rx={4}
                    fill={hovered ? '#333333' : '#111111'}
                    tabIndex={0}
                    style={{ cursor: 'pointer', outline: 'none' }}
                    onMouseEnter={() => setHoverIdx(i)}
                    onMouseLeave={() => setHoverIdx(null)}
                    onFocus={() => setHoverIdx(i)}
                    onBlur={() => setHoverIdx(null)}
                  />
                  {showDirectLabel && (
                    <text
                      x={x + barW / 2}
                      y={y - 6}
                      textAnchor="middle"
                      fontSize={11}
                      fontWeight={600}
                      fill="#333333"
                    >
                      {metric === 'count' ? v : currency(v)}
                    </text>
                  )}
                  <text
                    x={x + barW / 2}
                    y={height - 8}
                    textAnchor="middle"
                    fontSize={10}
                    fill="#666666"
                  >
                    {monthLabel(d.month)}
                  </text>
                </g>
              )
            })}
          </svg>

          {hoverIdx !== null && data[hoverIdx] && (
            <div
              className="absolute pointer-events-none bg-ink-900 text-white text-xs px-2.5 py-1.5 shadow-card"
              style={{
                borderRadius: '2px',
                left: `${((padLeft + hoverIdx * band + band / 2) / width) * 100}%`,
                top: 0,
                transform: 'translate(-50%, -100%)',
              }}
            >
              <p className="font-semibold whitespace-nowrap">{monthLabelFull(data[hoverIdx].month)}</p>
              <p className="whitespace-nowrap text-white/80">{data[hoverIdx].count} atendimento{data[hoverIdx].count === 1 ? '' : 's'}</p>
              <p className="whitespace-nowrap text-white/80">{currency(Number(data[hoverIdx].revenue))}</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function PerformancePanel({ isManager }: { isManager: boolean }) {
  const [range, setRange] = useState<RangePreset>('182')
  const [groomerId, setGroomerId] = useState<number | ''>('')
  const [metric, setMetric] = useState<Metric>('count')

  const { data, isLoading } = useQuery({
    queryKey: ['gt-performance', range, groomerId],
    queryFn: () => getGtPerformance({
      start_date: isoDaysAgo(Number(range)),
      groomer: groomerId || undefined,
    }),
  })

  const totals = useMemo(() => {
    const daily = data?.daily ?? []
    const count = daily.reduce((s, r) => s + r.count, 0)
    const revenue = daily.reduce((s, r) => s + Number(r.revenue), 0)
    return { count, revenue, avg: count > 0 ? revenue / count : 0 }
  }, [data])

  return (
    <div className="space-y-6">
      {/* Filters — one row, above everything it scopes */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex border border-ink-100 overflow-hidden" style={{ borderRadius: '2px' }}>
          {RANGE_OPTIONS.map((r) => (
            <button
              key={r.key}
              onClick={() => setRange(r.key)}
              className="px-3 py-1.5 text-xs font-medium transition-colors"
              style={{
                background: range === r.key ? '#111111' : '#fff',
                color: range === r.key ? '#fff' : '#666666',
              }}
            >
              {r.label}
            </button>
          ))}
        </div>

        {isManager && (
          <select
            className="input w-52 text-sm"
            value={groomerId}
            onChange={(e) => setGroomerId(e.target.value ? Number(e.target.value) : '')}
          >
            <option value="">Todos os profissionais</option>
            {data?.groomers.map((g) => (
              <option key={g.id} value={g.id}>{g.full_name}</option>
            ))}
          </select>
        )}

        <div className="flex border border-ink-100 overflow-hidden ml-auto" style={{ borderRadius: '2px' }}>
          {(['count', 'revenue'] as Metric[]).map((m) => (
            <button
              key={m}
              onClick={() => setMetric(m)}
              className="px-3 py-1.5 text-xs font-medium transition-colors"
              style={{
                background: metric === m ? '#111111' : '#fff',
                color: metric === m ? '#fff' : '#666666',
              }}
            >
              {m === 'count' ? 'Atendimentos' : 'Faturamento'}
            </button>
          ))}
        </div>
      </div>

      {isLoading || !data ? (
        <div className="card p-12 text-center text-sm text-ink-300">A carregar...</div>
      ) : (
        <>
          {/* Stat tiles */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="stat-card">
              <span className="stat-label">Atendimentos no período</span>
              <span className="stat-value">{totals.count}</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Faturamento no período</span>
              <span className="stat-value">{currency(totals.revenue)}</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Ticket médio</span>
              <span className="stat-value">{currency(totals.avg)}</span>
            </div>
          </div>

          <MonthlyChart data={data.monthly} metric={metric} />

          {/* Daily breakdown */}
          <div>
            <h2 className="section-title">Dados de Atendimento por Data{isManager ? ' e Profissional' : ''}</h2>
            {data.daily.length === 0 ? (
              <div className="card p-12 text-center text-sm text-ink-300">
                Sem atendimentos concluídos no período selecionado.
              </div>
            ) : (
              <div className="card overflow-x-auto">
                <table className="table-auto w-full">
                  <thead>
                    <tr>
                      <th>Data</th>
                      {isManager && <th>Profissional</th>}
                      <th className="text-right">Atendimentos</th>
                      <th className="text-right">Faturamento</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.daily.map((r, i) => (
                      <tr key={`${r.date}-${r.groomer_id ?? 'x'}-${i}`}>
                        <td>{new Date(r.date + 'T00:00:00').toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit', year: 'numeric' })}</td>
                        {isManager && <td>{r.groomer_name ?? '—'}</td>}
                        <td className="text-right tabular-nums">{r.count}</td>
                        <td className="text-right tabular-nums font-semibold text-ink-900">{currency(Number(r.revenue))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
