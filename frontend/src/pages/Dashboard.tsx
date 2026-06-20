import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Plus, Download, Calendar, Store, ChevronRight, Trash2 } from 'lucide-react'
import { getSessions, getStores, createSession, deleteSession, exportSessions } from '../api/groomer'
import type { Store as StoreType, WorkSessionListItem } from '../types'

const MONTH_NAMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

interface SessionForm {
  date: string
  store: number
  notes: string
  is_complementary: boolean
}

export default function Dashboard() {
  const qc = useQueryClient()
  const [showNew, setShowNew] = useState(false)
  const [filterStart, setFilterStart] = useState('')
  const [filterEnd, setFilterEnd] = useState('')

  const { data: sessions = [], isLoading } = useQuery<WorkSessionListItem[]>({
    queryKey: ['sessions', filterStart, filterEnd],
    queryFn: () => getSessions({ start_date: filterStart || undefined, end_date: filterEnd || undefined }),
  })

  const { data: stores = [] } = useQuery<StoreType[]>({
    queryKey: ['stores'],
    queryFn: getStores,
  })

  const { register, handleSubmit, reset } = useForm<SessionForm>({
    defaultValues: { date: new Date().toISOString().split('T')[0], store: 0, notes: '', is_complementary: false },
  })

  const createMutation = useMutation({
    mutationFn: (data: SessionForm) => createSession({ ...data, store: Number(data.store) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['sessions'] })
      setShowNew(false)
      reset()
    },
  })

  const deleteMutation = useMutation({
    mutationFn: deleteSession,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sessions'] }),
  })

  async function handleExport() {
    const blob = await exportSessions({
      start_date: filterStart || undefined,
      end_date: filterEnd || undefined,
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'listagem-servicos.xlsx'
    a.click()
    URL.revokeObjectURL(url)
  }

  // Group sessions by month
  const grouped = useMemo(() =>
    sessions.reduce<Record<string, WorkSessionListItem[]>>((acc, s) => {
      const [year, month] = s.date.split('-')
      const key = `${year}-${month}`
      if (!acc[key]) acc[key] = []
      acc[key].push(s)
      return acc
    }, {}),
    [sessions]
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dias de Trabalho</h1>
          <p className="text-sm text-gray-500 mt-0.5">Registe os seus serviços diários</p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleExport} className="btn-secondary">
            <Download size={16} /> Exportar XLSX
          </button>
          <button onClick={() => setShowNew(true)} className="btn-primary">
            <Plus size={16} /> Novo Dia
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4 flex gap-4 items-end flex-wrap">
        <div>
          <label className="label">De</label>
          <input
            type="date"
            className="input"
            value={filterStart}
            onChange={(e) => setFilterStart(e.target.value)}
          />
        </div>
        <div>
          <label className="label">Até</label>
          <input
            type="date"
            className="input"
            value={filterEnd}
            onChange={(e) => setFilterEnd(e.target.value)}
          />
        </div>
        {(filterStart || filterEnd) && (
          <button className="btn-secondary" onClick={() => { setFilterStart(''); setFilterEnd('') }}>
            Limpar filtros
          </button>
        )}
      </div>

      {/* New session modal */}
      {showNew && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="card p-6 w-full max-w-md">
            <h2 className="text-lg font-semibold mb-4">Novo Dia de Trabalho</h2>

            {stores.length === 0 && (
              <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
                Ainda não tem lojas configuradas.{' '}
                <Link to="/settings" className="underline font-medium">
                  Adicione uma em Configurações.
                </Link>
              </div>
            )}

            <form onSubmit={handleSubmit((d) => createMutation.mutate(d))} className="space-y-4">
              <div>
                <label className="label">Data *</label>
                <input type="date" className="input" {...register('date', { required: true })} />
              </div>
              <div>
                <label className="label">Loja *</label>
                <select className="input" {...register('store', { required: true, min: 1 })}>
                  <option value={0} disabled>Selecionar loja...</option>
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Observações</label>
                <textarea className="input resize-none" rows={2} {...register('notes', { maxLength: 200 })} />
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="is_complementary"
                  type="checkbox"
                  className="w-4 h-4 accent-byellow"
                  {...register('is_complementary')}
                />
                <label htmlFor="is_complementary" className="text-sm text-ink-700 cursor-pointer">
                  Dia Complementar
                  <span className="ml-1 text-xs text-ink-500">(feriado / dia extra — 40% groomer)</span>
                </label>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" className="btn-secondary flex-1" onClick={() => setShowNew(false)}>
                  Cancelar
                </button>
                <button type="submit" disabled={createMutation.isPending} className="btn-primary flex-1">
                  {createMutation.isPending ? 'A criar...' : 'Criar Dia'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Sessions list */}
      {isLoading ? (
        <div className="text-center py-12 text-ink-300">A carregar...</div>
      ) : sessions.length === 0 ? (
        <div className="card p-12 text-center">
          <Calendar size={40} className="mx-auto text-ink-100 mb-4" />
          <p className="text-ink-500 font-medium">Ainda sem dias de trabalho</p>
          <p className="text-sm text-ink-300 mt-1">Clique em "Novo Dia" para começar.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped)
            .sort(([a], [b]) => b.localeCompare(a))
            .map(([key, items]) => {
              const [year, monthNum] = key.split('-')
              const monthLabel = `${MONTH_NAMES[parseInt(monthNum) - 1]} ${year}`
              return (
                <div key={key}>
                  <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">
                    {monthLabel}
                  </h2>
                  <div className="card divide-y divide-gray-100">
                    {items.map((session) => (
                      <div key={session.id} className="flex items-center px-5 py-4 hover:bg-gray-50 group">
                        <div className="w-10 text-center mr-4">
                          <span className="text-xl font-bold text-brand-600">
                            {session.date.split('-')[2]}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <Store size={14} className="text-gray-400 shrink-0" />
                            <span className="font-medium text-gray-900">{session.store_name}</span>
                          </div>
                          <p className="text-sm text-gray-500 mt-0.5">
                            {session.animal_count} animal{session.animal_count !== 1 ? 'is' : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              if (confirm('Eliminar este dia de trabalho e todos os registos?')) {
                                deleteMutation.mutate(session.id)
                              }
                            }}
                            className="opacity-0 group-hover:opacity-100 p-2 text-red-400 hover:bg-red-50 rounded-lg transition-all"
                          >
                            <Trash2 size={16} />
                          </button>
                          <Link
                            to={`/session/${session.id}`}
                            className="flex items-center gap-1 text-brand-600 hover:text-brand-700 text-sm font-medium"
                          >
                            Abrir <ChevronRight size={16} />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
        </div>
      )}
    </div>
  )
}
