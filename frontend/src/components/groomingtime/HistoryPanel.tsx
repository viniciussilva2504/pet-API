import { useQuery } from '@tanstack/react-query'
import { Users, Dog, CalendarCheck, Euro } from 'lucide-react'
import { getGtSummary } from '../../api/groomingtime'

export default function HistoryPanel() {
  const { data, isLoading } = useQuery({
    queryKey: ['gt-summary'],
    queryFn: getGtSummary,
    refetchInterval: 30_000,
  })

  if (isLoading || !data) {
    return <div className="text-center py-12 text-ink-300">A carregar...</div>
  }

  const { totals, recent_history } = data

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="stat-card">
          <div className="flex items-center gap-2"><Users size={14} className="text-bblue" /><span className="stat-label">Clientes</span></div>
          <span className="stat-value">{totals.clients}</span>
        </div>
        <div className="stat-card">
          <div className="flex items-center gap-2"><Dog size={14} className="text-bblue" /><span className="stat-label">Pets</span></div>
          <span className="stat-value">{totals.pets}</span>
        </div>
        <div className="stat-card">
          <div className="flex items-center gap-2"><CalendarCheck size={14} className="text-bblue" /><span className="stat-label">Concluídos</span></div>
          <span className="stat-value">{totals.completed}</span>
        </div>
        <div className="stat-card">
          <div className="flex items-center gap-2"><Euro size={14} className="text-bblue" /><span className="stat-label">Faturado</span></div>
          <span className="stat-value">{Number(totals.revenue_total).toLocaleString('pt-PT', { style: 'currency', currency: 'EUR' })}</span>
        </div>
      </div>

      <div>
        <h2 className="section-title">Histórico de Atendimentos</h2>
        {recent_history.length === 0 ? (
          <div className="card p-12 text-center text-sm text-ink-300">
            Ainda sem atendimentos concluídos. O histórico é construído automaticamente à medida que os atendimentos são finalizados no separador Painel.
          </div>
        ) : (
          <div className="card overflow-x-auto">
            <table className="table-auto w-full">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Pet</th>
                  <th>Cliente</th>
                  <th>Loja</th>
                  <th>Groomer</th>
                  <th className="text-right">Valor</th>
                </tr>
              </thead>
              <tbody>
                {recent_history.map((a) => (
                  <tr key={a.id}>
                    <td>{a.finished_at ? new Date(a.finished_at).toLocaleString('pt-PT', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}</td>
                    <td className="font-medium text-ink-900">{a.pet_name} <span className="text-ink-300 font-normal">{a.pet_breed && `· ${a.pet_breed}`}</span></td>
                    <td>{a.client_name}</td>
                    <td>{a.store_name ?? '—'}</td>
                    <td>{a.groomer_name ?? '—'}</td>
                    <td className="text-right font-semibold text-bblue">
                      {Number(a.price).toLocaleString('pt-PT', { style: 'currency', currency: 'EUR' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
