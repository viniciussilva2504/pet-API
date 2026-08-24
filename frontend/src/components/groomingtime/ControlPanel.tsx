import { useEffect, useMemo, useState, type DragEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Plus, Play, Bell, CheckCircle2, Clock, X } from 'lucide-react'
import {
  getGtAppointments, createGtAppointment, startGtAppointment,
  setGtAppointmentStep, finishGtAppointment, notifyGtClient,
} from '../../api/groomingtime'
import { getStores } from '../../api/groomer'
import type { GtAppointment, GtClient, ServiceStep, Store as StoreType } from '../../types'

const STEPS: { step: ServiceStep; label: string; icon: string }[] = [
  { step: 'preparation', label: 'Preparo', icon: '🔧' },
  { step: 'bath', label: 'Banho', icon: '🛁' },
  { step: 'drying', label: 'Secagem', icon: '💨' },
  { step: 'brushing', label: 'Escovagem', icon: '🪮' },
  { step: 'cutting', label: 'Tosquia', icon: '✂️' },
  { step: 'finishing', label: 'Finalização', icon: '✨' },
]

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, totalSeconds)
  const mins = Math.floor(s / 60)
  const secs = s % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

function InProgressCard({ appt }: { appt: GtAppointment }) {
  const qc = useQueryClient()
  const [now, setNow] = useState(Date.now())
  const [justNotified, setJustNotified] = useState(false)
  const [steps, setSteps] = useState(STEPS)
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null)

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  const remainingSeconds = appt.estimated_end_time
    ? Math.floor((new Date(appt.estimated_end_time).getTime() - now) / 1000)
    : 0

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['gt-appointments'] })
    qc.invalidateQueries({ queryKey: ['gt-summary'] })
  }

  const stepMutation = useMutation({
    mutationFn: (step: ServiceStep) => setGtAppointmentStep(appt.id, step),
    onSuccess: invalidate,
  })
  const finishMutation = useMutation({
    mutationFn: () => finishGtAppointment(appt.id),
    onSuccess: invalidate,
  })
  const notifyMutation = useMutation({
    mutationFn: () => notifyGtClient(appt.id, { template: 'ready_soon', channel: 'whatsapp' }),
    onSuccess: () => {
      invalidate()
      qc.invalidateQueries({ queryKey: ['gt-messages'] })
      setJustNotified(true)
      setTimeout(() => setJustNotified(false), 3000)
    },
  })

  const currentIdx = steps.findIndex((s) => s.step === appt.current_step)
  const shouldOfferNotify = remainingSeconds <= 300 && remainingSeconds > 0 && !appt.notification_sent

  const handleDragStart = (index: number) => {
    setDraggedIndex(index)
  }

  const handleDragOver = (e: DragEvent<HTMLButtonElement>, index: number) => {
    e.preventDefault()
    if (draggedIndex === null || draggedIndex === index) return

    const next = [...steps]
    const [dragged] = next.splice(draggedIndex, 1)
    next.splice(index, 0, dragged)
    setSteps(next)
    setDraggedIndex(index)
  }

  const handleDragEnd = () => {
    setDraggedIndex(null)
  }

  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h3 className="font-semibold text-ink-900">{appt.pet_name}</h3>
          <p className="text-xs text-ink-500">{appt.client_name} · {appt.client_phone}</p>
          {appt.pet_breed && <p className="text-xs text-ink-300">{appt.pet_breed}</p>}
        </div>
        <div className="text-right shrink-0">
          <div className="flex items-center gap-1 justify-end">
            <Clock size={13} className={remainingSeconds <= 300 ? 'text-bred' : 'text-ink-400'} />
            <span className={`text-lg font-bold tabular-nums ${remainingSeconds <= 300 ? 'text-bred' : 'text-ink-900'}`}>
              {formatClock(remainingSeconds)}
            </span>
          </div>
          <p className="text-[11px] text-ink-300">tempo restante</p>
        </div>
      </div>

      {shouldOfferNotify && (
        <div className="mb-4 p-3 bg-byellow-light border border-byellow flex items-center justify-between gap-3" style={{ borderRadius: '2px' }}>
          <span className="text-xs text-ink-700">⏰ Faltam 5 minutos ou menos!</span>
          <button
            onClick={() => notifyMutation.mutate()}
            disabled={notifyMutation.isPending}
            className="btn-primary text-xs px-3 py-1.5"
          >
            <Bell size={13} /> Notificar Cliente
          </button>
        </div>
      )}
      {justNotified && (
        <p className="mb-4 text-xs text-bblue">✓ Mensagem registada e enviada ao cliente.</p>
      )}

      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-4">
        {steps.map((s, idx) => {
          const state = idx < currentIdx ? 'done' : idx === currentIdx ? 'current' : 'pending'
          return (
            <button
              key={s.step}
              onClick={() => stepMutation.mutate(s.step)}
              disabled={state === 'done'}
              draggable
              onDragStart={() => handleDragStart(idx)}
              onDragOver={(e) => handleDragOver(e, idx)}
              onDragEnd={handleDragEnd}
              title="Arraste para reordenar as etapas"
              className="flex flex-col items-center gap-1 p-2 text-center transition-colors border"
              style={{
                borderRadius: '2px',
                borderColor: state === 'current' ? '#111111' : '#e5e5e5',
                background: state === 'current' ? '#11111111' : state === 'done' ? '#f5f5f5' : '#fff',
                opacity: draggedIndex === idx ? 0.4 : state === 'done' ? 0.6 : 1,
                cursor: state === 'done' ? 'not-allowed' : 'grab',
              }}
            >
              <span className="text-base">{s.icon}</span>
              <span className="text-[10px] font-medium text-ink-700">{s.label}</span>
            </button>
          )
        })}
      </div>

      <button
        onClick={() => finishMutation.mutate()}
        disabled={finishMutation.isPending}
        className="btn-primary w-full justify-center text-sm"
      >
        <CheckCircle2 size={15} /> Finalizar Atendimento
      </button>
    </div>
  )
}

function NewAppointmentModal({
  clients, onClose,
}: {
  clients: GtClient[]
  onClose: () => void
}) {
  const qc = useQueryClient()
  const { data: stores = [] } = useQuery<StoreType[]>({ queryKey: ['stores'], queryFn: getStores })
  const { register, handleSubmit, watch, reset } = useForm({
    defaultValues: {
      client: 0, pet: 0, store: 0,
      scheduled_time: new Date().toISOString().slice(0, 16),
      estimated_duration: 60, price: '',
    },
  })
  const selectedClientId = Number(watch('client'))
  const pets = clients.find((c) => c.id === selectedClientId)?.pets ?? []

  const createMutation = useMutation({
    mutationFn: (d: { pet: number; store: number; scheduled_time: string; estimated_duration: number; price: string }) =>
      createGtAppointment({
        pet: Number(d.pet),
        store: d.store ? Number(d.store) : null,
        scheduled_time: new Date(d.scheduled_time).toISOString(),
        estimated_duration: Number(d.estimated_duration),
        price: d.price || '0',
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['gt-appointments'] })
      qc.invalidateQueries({ queryKey: ['gt-summary'] })
      reset()
      onClose()
    },
  })

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="card p-6 w-full max-w-md">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-ink-900">Novo Agendamento</h2>
          <button onClick={onClose} className="text-ink-300 hover:text-ink-700"><X size={18} /></button>
        </div>

        {clients.length === 0 ? (
          <p className="text-sm text-ink-500">
            Ainda não há clientes cadastrados. Adicione um cliente e um pet no separador <strong>Cadastro</strong> primeiro.
          </p>
        ) : (
          <form
            onSubmit={handleSubmit((d) => createMutation.mutate(d as any))}
            className="space-y-4"
          >
            <div>
              <label className="label">Cliente *</label>
              <select className="input" {...register('client', { required: true, min: 1, valueAsNumber: true })}>
                <option value={0} disabled>Selecionar cliente...</option>
                {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Pet *</label>
              <select className="input" {...register('pet', { required: true, min: 1, valueAsNumber: true })} disabled={!selectedClientId}>
                <option value={0} disabled>{selectedClientId ? 'Selecionar pet...' : 'Escolha um cliente primeiro'}</option>
                {pets.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.breed || p.animal_type})</option>)}
              </select>
              {selectedClientId !== 0 && pets.length === 0 && (
                <p className="text-xs text-bred mt-1">Este cliente ainda não tem pets cadastrados.</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Data/Hora *</label>
                <input type="datetime-local" className="input" {...register('scheduled_time', { required: true })} />
              </div>
              <div>
                <label className="label">Loja</label>
                <select className="input" {...register('store', { valueAsNumber: true })}>
                  <option value={0}>—</option>
                  {stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Duração (min) *</label>
                <input type="number" min={15} max={300} className="input" {...register('estimated_duration', { required: true, valueAsNumber: true })} />
              </div>
              <div>
                <label className="label">Valor (€)</label>
                <input type="number" step="0.01" min="0" className="input" {...register('price')} />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button type="button" className="btn-secondary flex-1" onClick={onClose}>Cancelar</button>
              <button type="submit" disabled={createMutation.isPending} className="btn-primary flex-1">
                {createMutation.isPending ? 'A criar...' : 'Agendar'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

export default function ControlPanel({ clients }: { clients: GtClient[] }) {
  const qc = useQueryClient()
  const [showNew, setShowNew] = useState(false)
  const [startingId, setStartingId] = useState<number | null>(null)

  const { data: pending = [] } = useQuery({
    queryKey: ['gt-appointments', 'pending'],
    queryFn: () => getGtAppointments({ status: 'pending' }),
  })
  const { data: inProgress = [] } = useQuery({
    queryKey: ['gt-appointments', 'in_progress'],
    queryFn: () => getGtAppointments({ status: 'in_progress' }),
  })

  const startMutation = useMutation({
    mutationFn: (id: number) => startGtAppointment(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['gt-appointments'] })
      qc.invalidateQueries({ queryKey: ['gt-summary'] })
      setStartingId(null)
    },
  })

  const upcomingSorted = useMemo(
    () => [...pending].sort((a, b) => a.scheduled_time.localeCompare(b.scheduled_time)),
    [pending]
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-ink-900">Atendimentos em Curso</h2>
        <button onClick={() => setShowNew(true)} className="btn-primary text-sm">
          <Plus size={15} /> Novo Agendamento
        </button>
      </div>

      {inProgress.length === 0 ? (
        <div className="card p-8 text-center text-sm text-ink-300">Nenhum atendimento em curso neste momento.</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {inProgress.map((appt) => <InProgressCard key={appt.id} appt={appt} />)}
        </div>
      )}

      <div>
        <h2 className="font-semibold text-ink-900 mb-3">Próximos Agendamentos</h2>
        {upcomingSorted.length === 0 ? (
          <div className="card p-8 text-center text-sm text-ink-300">Sem agendamentos pendentes.</div>
        ) : (
          <div className="card divide-y divide-gray-100">
            {upcomingSorted.map((appt) => (
              <div key={appt.id} className="flex items-center px-5 py-3 gap-4">
                <div className="w-20 text-sm font-semibold text-bblue shrink-0">
                  {new Date(appt.scheduled_time).toLocaleString('pt-PT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-ink-900">{appt.pet_name} <span className="text-ink-300 font-normal">· {appt.client_name}</span></p>
                  <p className="text-xs text-ink-500">{appt.estimated_duration} min {appt.store_name ? `· ${appt.store_name}` : ''}</p>
                </div>
                <button
                  onClick={() => { setStartingId(appt.id); startMutation.mutate(appt.id) }}
                  disabled={startMutation.isPending && startingId === appt.id}
                  className="btn-secondary text-xs shrink-0"
                >
                  <Play size={13} /> Iniciar
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {showNew && <NewAppointmentModal clients={clients} onClose={() => setShowNew(false)} />}
    </div>
  )
}
