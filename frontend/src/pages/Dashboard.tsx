import { useState, useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Plus, Download, Calendar, Store, ChevronRight, Trash2 } from 'lucide-react'
import { getSessions, getStores, createSession, deleteSession, exportSessions } from '../api/groomer'
import type { Store as StoreType, WorkSessionListItem } from '../types'

const MONTH_NAMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

const DAYS_PT = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado']

function formatDayLabel(dateStr: string): string {
  // Parse as local date to avoid UTC offset shifting the day
  const [year, month, day] = dateStr.split('-').map(Number)
  const d = new Date(year, month - 1, day)
  const weekday = DAYS_PT[d.getDay()]
  return `${weekday} ${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year} — `
}

const QUOTES = [
  { text: 'A liderança não é uma posição ou um título. É uma acção e um exemplo.', book: 'O Monge e o Executivo', author: 'James C. Hunter' },
  { text: 'Servir é dar do seu melhor a quem depende de si.', book: 'O Monge e o Executivo', author: 'James C. Hunter' },
  { text: 'A mudança começa com um único pequeno hábito. Repita-o até se tornar quem você quer ser.', book: 'O Poder do Hábito', author: 'Charles Duhigg' },
  { text: 'Não tente motivar-se. Construa os sistemas que tornam o bom comportamento inevitável.', book: 'O Poder do Hábito', author: 'Charles Duhigg' },
  { text: 'Deixa. Deixa que as pessoas façam o que querem fazer e foca-te no que podes controlar: tu mesmo.', book: 'The Let Them Theory', author: 'Mel Robbins' },
  { text: 'A sua energia é o seu recurso mais valioso. Invista-a onde faz diferença.', book: 'The Let Them Theory', author: 'Mel Robbins' },
  { text: 'Melhoras de 1% por dia. Ao fim de um ano, serás 37 vezes melhor.', book: 'Atomic Habits', author: 'James Clear' },
  { text: 'Não se eleva ao nível das suas metas. Cai ao nível dos seus sistemas.', book: 'Atomic Habits', author: 'James Clear' },
  { text: 'A identidade vem de evidências. Cada acção é um voto para a pessoa que quer tornar-se.', book: 'Atomic Habits', author: 'James Clear' },
  { text: 'O talento não basta. Pessoas com mentalidade de crescimento acreditam que podem desenvolver qualquer habilidade.', book: 'Mindset', author: 'Carol S. Dweck' },
  { text: 'O esforço é o que transforma habilidade em realização.', book: 'Mindset', author: 'Carol S. Dweck' },
  { text: 'Primeiro entenda. Depois seja entendido. Isso muda tudo nas relações.', book: 'Os 7 Hábitos das Pessoas Altamente Eficazes', author: 'Stephen Covey' },
  { text: 'Comece com o fim em mente. Saiba para onde vai antes de dar o primeiro passo.', book: 'Os 7 Hábitos das Pessoas Altamente Eficazes', author: 'Stephen Covey' },
  { text: 'As pessoas não se importam com o quanto sabe, até saberem o quanto se importa.', book: 'Como Fazer Amigos e Influenciar Pessoas', author: 'Dale Carnegie' },
  { text: 'Um sorriso genuíno custa nada e vale tudo para quem o recebe.', book: 'Como Fazer Amigos e Influenciar Pessoas', author: 'Dale Carnegie' },
  { text: 'Conhece o inimigo, conhece-te a ti mesmo. Em cem batalhas, nunca serás derrotado.', book: 'A Arte da Guerra', author: 'Sun Tzu' },
  { text: 'A disciplina é a ponte entre os objectivos e a realização.', book: 'The 5 AM Club', author: 'Robin Sharma' },
  { text: 'As horas da manhã mais silenciosas são as mais produtivas. Proteja-as.', book: 'The 5 AM Club', author: 'Robin Sharma' },
  { text: 'Não espere por inspiração. A acção cria a motivação, não o contrário.', book: 'Faça o Trabalho', author: 'Steven Pressfield' },
  { text: 'Cada dia é uma nova oportunidade de construir algo extraordinário, um serviço de cada vez.', book: 'Drive', author: 'Daniel Pink' },
]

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

  // Pick a stable random quote per session (changes on page refresh, not on re-render)
  const quote = useRef(QUOTES[Math.floor(Math.random() * QUOTES.length)]).current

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
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-gray-900">Dias de Trabalho</h1>
          <p className="text-sm text-gray-500 mt-0.5">Registe os seus serviços diários</p>
          {/* Motivational quote */}
          <div className="mt-3 flex items-start gap-2 max-w-lg">
            <span className="text-bblue mt-0.5 shrink-0" style={{ fontSize: 14 }}>❝</span>
            <div>
              <p className="text-sm text-ink-700 italic leading-snug">{quote.text}</p>
              <p className="text-xs text-ink-400 mt-0.5">
                <span className="font-medium text-ink-500">{quote.book}</span>
                {' '}— {quote.author}
              </p>
            </div>
          </div>
        </div>
        <div className="flex gap-2 shrink-0">
          <button onClick={handleExport} className="btn-secondary">
            <Download size={16} /> Exportar XLSX
          </button>
          <button
            onClick={() => {
              const today = new Date().toISOString().split('T')[0]
              reset({ date: today, store: 0, notes: formatDayLabel(today), is_complementary: false })
              setShowNew(true)
            }}
            className="btn-primary"
          >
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
                            {session.is_complementary && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700">
                                complementar
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-gray-500 mt-0.5">
                            {session.animal_count} animal{session.animal_count !== 1 ? 'is' : ''}
                            {' · '}
                            {Number(session.total_value).toLocaleString('pt-PT', { style: 'currency', currency: 'EUR' })}
                            {Number(session.commission_value) > 0 && (
                              <span className="text-amber-700">
                                {' · comissão '}
                                {Number(session.commission_value).toLocaleString('pt-PT', { style: 'currency', currency: 'EUR' })}
                              </span>
                            )}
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
