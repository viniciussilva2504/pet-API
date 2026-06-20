import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search, BarChart2 } from 'lucide-react'
import { getServiceAnalytics, getServices } from '../api/groomer'

function fmt(v: string) {
  return Number(v).toLocaleString('pt-PT', { style: 'currency', currency: 'EUR' })
}

export default function ServiceAnalytics() {
  const [serviceFilter, setServiceFilter] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [search, setSearch] = useState('')

  const { data: services = [] } = useQuery({
    queryKey: ['services'],
    queryFn: getServices,
    staleTime: 1000 * 60 * 5,
  })

  const { data, isLoading } = useQuery({
    queryKey: ['analytics', search, startDate, endDate],
    queryFn: () =>
      getServiceAnalytics({
        service: search || undefined,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
      }),
    staleTime: 30000,
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Análise de Serviços</h1>
        <p className="text-sm text-ink-500 mt-0.5">Consulte quais serviços os groomers estão a realizar.</p>
      </div>

      {/* Filters */}
      <div className="card p-4 flex gap-3 flex-wrap items-end">
        <div className="flex-1 min-w-48">
          <label className="label">Pesquisar serviço</label>
          <div className="relative">
            <input
              className="input pr-9"
              placeholder="ex: handstripping"
              value={serviceFilter}
              maxLength={50}
              onChange={(e) => setServiceFilter(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && setSearch(serviceFilter)}
            />
            <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-300" />
          </div>
        </div>
        <div>
          <label className="label">De</label>
          <input type="date" className="input" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>
        <div>
          <label className="label">Até</label>
          <input type="date" className="input" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </div>
        <div className="flex gap-2">
          <button
            className="btn-primary"
            onClick={() => setSearch(serviceFilter)}
          >
            <Search size={14} /> Pesquisar
          </button>
          {(search || startDate || endDate) && (
            <button className="btn-secondary" onClick={() => { setSearch(''); setServiceFilter(''); setStartDate(''); setEndDate('') }}>
              Limpar
            </button>
          )}
        </div>
      </div>

      {/* Quick service selector */}
      {services.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {services.map((s) => (
            <button
              key={s.id}
              onClick={() => { setServiceFilter(s.name); setSearch(s.name) }}
              className="text-xs px-3 py-1.5 border border-ink-100 hover:border-bblue hover:text-bblue transition-colors"
              style={{ borderRadius: '2px' }}
            >
              {s.name}
            </button>
          ))}
        </div>
      )}

      {isLoading ? (
        <div className="card p-10 text-center text-ink-300 text-sm">A carregar análise...</div>
      ) : !data ? null : (
        <>
          {/* Service summary */}
          {data.services.length === 0 ? (
            <div className="card p-10 text-center">
              <BarChart2 size={32} className="mx-auto text-ink-100 mb-3" />
              <p className="text-sm text-ink-300">Sem resultados para os filtros aplicados.</p>
            </div>
          ) : (
            <div className="card">
              <div className="px-4 py-3 border-b border-ink-100 flex items-center justify-between">
                <p className="section-title">Resumo por Serviço</p>
                <span className="text-xs text-ink-500">{data.services.length} serviços</span>
              </div>
              <table className="table-auto w-full">
                <thead>
                  <tr>
                    <th>Serviço</th>
                    <th>Preço Unit.</th>
                    <th>Realizações</th>
                    <th>Total Faturado</th>
                  </tr>
                </thead>
                <tbody>
                  {data.services.map((s) => (
                    <tr key={s.service_id}>
                      <td className="font-medium text-ink-900">{s.service_name}</td>
                      <td>{fmt(s.unit_price)}</td>
                      <td>
                        <span className="badge-blue">{s.count}×</span>
                      </td>
                      <td className="font-semibold text-ink-900">{fmt(s.total_value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Per groomer detail */}
          {data.groomers.length > 0 && (
            <div className="card">
              <div className="px-4 py-3 border-b border-ink-100">
                <p className="section-title">Detalhe por Groomer</p>
              </div>
              <table className="table-auto w-full">
                <thead>
                  <tr>
                    <th>Groomer</th>
                    <th>Serviço</th>
                    <th>Realizações</th>
                    <th>Total</th>
                    <th>Última vez</th>
                  </tr>
                </thead>
                <tbody>
                  {data.groomers.map((g, idx) => (
                    <tr key={idx}>
                      <td>
                        <p className="font-semibold text-ink-900 text-xs">{g.full_name}</p>
                        <p className="text-ink-300 text-xs">@{g.username}</p>
                      </td>
                      <td>{g.service_name}</td>
                      <td><span className="badge-blue">{g.count}×</span></td>
                      <td className="font-semibold">{fmt(g.total_value)}</td>
                      <td className="text-ink-500">{g.last_date ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  )
}
