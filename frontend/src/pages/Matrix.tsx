import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Users, CalendarDays, PawPrint, Euro, ShieldAlert, Percent } from 'lucide-react'
import { getManagerMatrix } from '../api/groomer'

function formatMoney(value: string) {
  return Number(value).toLocaleString('pt-PT', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
  })
}

export default function Matrix() {
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['manager-matrix', startDate, endDate],
    queryFn: () =>
      getManagerMatrix({
        start_date: startDate || undefined,
        end_date: endDate || undefined,
      }),
  })

  const isForbidden = useMemo(() => {
    return (
      typeof error === 'object' &&
      error !== null &&
      'response' in error &&
      typeof (error as { response?: { status?: number } }).response?.status === 'number' &&
      (error as { response?: { status?: number } }).response?.status === 403
    )
  }, [error])

  if (isForbidden) {
    return (
      <div className="card p-8 text-center">
        <ShieldAlert size={36} className="mx-auto text-amber-500 mb-3" />
        <h1 className="text-xl font-bold text-gray-900">Acesso apenas para gestor</h1>
        <p className="text-gray-500 mt-2">
          Esta matriz consolidada so esta disponivel para utilizadores com permissao de gestor.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Matriz de Groomers</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Visao consolidada dos trabalhos de toda a equipa.
          </p>
        </div>

        <div className="card p-3 flex items-end gap-3 flex-wrap">
          <div>
            <label className="label">De</label>
            <input
              type="date"
              className="input"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div>
            <label className="label">Ate</label>
            <input
              type="date"
              className="input"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
          {(startDate || endDate) && (
            <button
              className="btn-secondary"
              onClick={() => {
                setStartDate('')
                setEndDate('')
              }}
            >
              Limpar
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="card p-10 text-center text-gray-400">A carregar matriz...</div>
      ) : isError ? (
        <div className="card p-10 text-center text-red-500">
          Nao foi possivel carregar a matriz agora. Tente novamente.
        </div>
      ) : !data ? (
        <div className="card p-10 text-center text-gray-400">Sem dados disponiveis.</div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
            <div className="card p-4">
              <p className="text-xs uppercase tracking-wider text-gray-400">Groomers</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{data.summary.groomers_count}</p>
              <Users size={16} className="text-brand-600 mt-2" />
            </div>
            <div className="card p-4">
              <p className="text-xs uppercase tracking-wider text-gray-400">Sessoes</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{data.summary.sessions_count}</p>
              <CalendarDays size={16} className="text-brand-600 mt-2" />
            </div>
            <div className="card p-4">
              <p className="text-xs uppercase tracking-wider text-gray-400">Animais</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{data.summary.animals_count}</p>
              <PawPrint size={16} className="text-brand-600 mt-2" />
            </div>
            <div className="card p-4">
              <p className="text-xs uppercase tracking-wider text-gray-400">Faturacao</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {formatMoney(data.summary.total_value)}
              </p>
              <Euro size={16} className="text-brand-600 mt-2" />
            </div>
            <div className="card p-4">
              <p className="text-xs uppercase tracking-wider text-gray-400">Comissoes</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {formatMoney(data.summary.total_commission)}
              </p>
              <Percent size={16} className="text-brand-600 mt-2" />
            </div>
          </div>

          <div className="space-y-4">
            {data.groomers.length === 0 ? (
              <div className="card p-10 text-center text-gray-400">Nenhum trabalho no periodo.</div>
            ) : (
              data.groomers.map((groomer) => (
                <div key={groomer.id} className="card p-5">
                  <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
                    <div>
                      <h2 className="text-lg font-semibold text-gray-900">{groomer.full_name}</h2>
                      <p className="text-xs text-gray-500">@{groomer.username}</p>
                    </div>
                    <div className="flex gap-2 flex-wrap text-sm">
                      <span className="px-2 py-1 rounded-full bg-gray-100 text-gray-700">
                        {groomer.sessions_count} sessoes
                      </span>
                      <span className="px-2 py-1 rounded-full bg-gray-100 text-gray-700">
                        {groomer.animals_count} animais
                      </span>
                      <span className="px-2 py-1 rounded-full bg-brand-50 text-brand-700 border border-brand-100">
                        {formatMoney(groomer.total_value)}
                      </span>
                      <span className="px-2 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-100">
                        {formatMoney(groomer.total_commission)} comissao
                      </span>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-gray-500 border-b border-gray-100">
                          <th className="py-2 pr-2 font-medium">Data</th>
                          <th className="py-2 pr-2 font-medium">Loja</th>
                          <th className="py-2 pr-2 font-medium">Animais</th>
                          <th className="py-2 pr-2 font-medium">Total</th>
                          <th className="py-2 font-medium">Comissao</th>
                        </tr>
                      </thead>
                      <tbody>
                        {groomer.sessions.map((session) => (
                          <tr key={session.id} className="border-b border-gray-50">
                            <td className="py-2 pr-2 text-gray-800">
                              {session.date}
                              {session.is_complementary && (
                                <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 align-middle">
                                  complementar
                                </span>
                              )}
                            </td>
                            <td className="py-2 pr-2 text-gray-700">{session.store_name}</td>
                            <td className="py-2 pr-2 text-gray-700">{session.animal_count}</td>
                            <td className="py-2 pr-2 font-medium text-gray-900">
                              {formatMoney(session.total_value)}
                            </td>
                            <td className="py-2 font-medium text-amber-700">
                              {formatMoney(session.commission_value)}
                              <span className="text-gray-400 font-normal"> ({session.commission_rate}%)</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  )
}
