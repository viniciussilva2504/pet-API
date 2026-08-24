import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { PlayCircle, Users, MessageSquare, History, TrendingUp, type LucideIcon } from 'lucide-react'
import { getGtClients } from '../api/groomingtime'
import { useAuthStore } from '../store/authStore'
import ControlPanel from '../components/groomingtime/ControlPanel'
import ClientsPanel from '../components/groomingtime/ClientsPanel'
import MessagesPanel from '../components/groomingtime/MessagesPanel'
import HistoryPanel from '../components/groomingtime/HistoryPanel'
import PerformancePanel from '../components/groomingtime/PerformancePanel'

type Tab = 'control' | 'cadastro' | 'mensagens' | 'historico' | 'performance'

const TABS: { key: Tab; label: string; icon: LucideIcon }[] = [
  { key: 'control', label: 'Painel', icon: PlayCircle },
  { key: 'cadastro', label: 'Cadastro', icon: Users },
  { key: 'mensagens', label: 'Mensagens', icon: MessageSquare },
  { key: 'historico', label: 'Histórico', icon: History },
  { key: 'performance', label: 'Dados de Atendimento', icon: TrendingUp },
]

export default function GroomingTime() {
  const [tab, setTab] = useState<Tab>('control')
  const [search, setSearch] = useState('')
  const isManager = useAuthStore((s) => s.isStaff)

  const { data: clients = [] } = useQuery({
    queryKey: ['gt-clients', search],
    queryFn: () => getGtClients(search ? { search } : undefined),
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">GroomingTime</h1>
        <p className="text-sm text-ink-500 mt-0.5">
          Controlo de atendimento, cadastro de clientes/pets e mensageria — tudo consolidado num só lugar.
        </p>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 border-b border-ink-100">
        {TABS.map(({ key, label, icon: Icon }) => {
          const active = tab === key
          return (
            <button
              key={key}
              onClick={() => setTab(key)}
              className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors border-b-2"
              style={{
                borderColor: active ? '#111111' : 'transparent',
                color: active ? '#111111' : '#666666',
              }}
            >
              <Icon size={15} />
              {label}
            </button>
          )
        })}
      </div>

      {tab === 'control' && <ControlPanel clients={clients} />}
      {tab === 'cadastro' && <ClientsPanel clients={clients} search={search} onSearchChange={setSearch} />}
      {tab === 'mensagens' && <MessagesPanel clients={clients} />}
      {tab === 'historico' && <HistoryPanel />}
      {tab === 'performance' && <PerformancePanel isManager={isManager} />}
    </div>
  )
}
