import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Plus, Trash2, Store, CheckCircle, XCircle } from 'lucide-react'
import { getGroomers, createGroomer, toggleGroomerActive } from '../api/auth'
import { getStores, getAssignments, createAssignment, deleteAssignment } from '../api/groomer'
import type { GroomerUser } from '../types'

interface GroomerForm {
  first_name: string
  last_name: string
  username: string
  email: string
  password: string
}

export default function GroomerManagement() {
  const qc = useQueryClient()
  const [selected, setSelected] = useState<GroomerUser | null>(null)
  const [showForm, setShowForm] = useState(false)

  const { data: groomers = [], isLoading } = useQuery({
    queryKey: ['groomers'],
    queryFn: getGroomers,
  })

  const { data: stores = [] } = useQuery({
    queryKey: ['stores'],
    queryFn: getStores,
    staleTime: 1000 * 60 * 5,
  })

  const { data: assignments = [] } = useQuery({
    queryKey: ['assignments', selected?.id],
    queryFn: () => getAssignments(selected!.id),
    enabled: !!selected,
  })

  const { register, handleSubmit, reset } = useForm<GroomerForm>()

  const createMutation = useMutation({
    mutationFn: createGroomer,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['groomers'] })
      setShowForm(false)
      reset()
    },
  })

  const toggleMutation = useMutation({
    mutationFn: ({ id, is_active }: { id: number; is_active: boolean }) =>
      toggleGroomerActive(id, is_active),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['groomers'] }),
  })

  const assignMutation = useMutation({
    mutationFn: ({ groomer, store }: { groomer: number; store: number }) =>
      createAssignment(groomer, store),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['assignments', selected?.id] }),
  })

  const unassignMutation = useMutation({
    mutationFn: deleteAssignment,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['assignments', selected?.id] }),
  })

  const assignedStoreIds = new Set(assignments.map((a) => a.store))

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">Gestão de Groomers</h1>
          <p className="text-sm text-ink-500 mt-0.5">Registe operadores e atribua lojas.</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus size={15} /> Novo Groomer
        </button>
      </div>

      {/* Create form */}
      {showForm && (
        <div className="card p-6">
          <h2 className="font-semibold text-ink-900 mb-4">Novo Groomer</h2>
          <form onSubmit={handleSubmit((d) => createMutation.mutate(d))} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Nome *</label>
                <input className="input" {...register('first_name', { required: true, maxLength: 50 })} />
              </div>
              <div>
                <label className="label">Apelido *</label>
                <input className="input" {...register('last_name', { required: true, maxLength: 50 })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Utilizador *</label>
                <input className="input" {...register('username', { required: true, maxLength: 50 })} />
              </div>
              <div>
                <label className="label">Email</label>
                <input type="email" className="input" {...register('email', { maxLength: 100 })} />
              </div>
            </div>
            <div>
              <label className="label">Senha Inicial *</label>
              <input type="password" className="input" {...register('password', { required: true, maxLength: 50 })} />
            </div>
            {createMutation.isError && (
              <p className="text-sm text-bred">Erro ao criar groomer. Verifique os dados.</p>
            )}
            <div className="flex gap-3">
              <button type="button" className="btn-secondary" onClick={() => { setShowForm(false); reset() }}>Cancelar</button>
              <button type="submit" className="btn-primary" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'A criar...' : 'Criar Groomer'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Groomer list */}
        <div className="card">
          <div className="px-4 py-3 border-b border-ink-100">
            <p className="section-title">Operadores</p>
          </div>
          {isLoading ? (
            <p className="text-center py-8 text-ink-300 text-sm">A carregar...</p>
          ) : groomers.length === 0 ? (
            <p className="text-center py-8 text-ink-300 text-sm">Nenhum groomer registado.</p>
          ) : (
            <ul className="divide-y divide-ink-100">
              {groomers.map((g) => (
                <li
                  key={g.id}
                  onClick={() => setSelected(g)}
                  className="flex items-center justify-between px-4 py-3 cursor-pointer transition-colors"
                  style={{ background: selected?.id === g.id ? '#EEF2FF' : 'transparent' }}
                >
                  <div>
                    <p className="text-sm font-semibold text-ink-900">{g.full_name}</p>
                    <p className="text-xs text-ink-500">@{g.username}</p>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); toggleMutation.mutate({ id: g.id, is_active: !g.is_active }) }}
                    className="p-1"
                    title={g.is_active ? 'Desativar' : 'Ativar'}
                  >
                    {g.is_active
                      ? <CheckCircle size={18} className="text-bblue" />
                      : <XCircle size={18} className="text-ink-300" />
                    }
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Store assignment */}
        <div className="card">
          <div className="px-4 py-3 border-b border-ink-100">
            <p className="section-title">
              {selected ? `Lojas — ${selected.full_name}` : 'Selecione um groomer'}
            </p>
          </div>
          {!selected ? (
            <p className="text-center py-8 text-ink-300 text-sm flex items-center justify-center gap-2">
              <Store size={16} /> Selecione um groomer à esquerda.
            </p>
          ) : stores.length === 0 ? (
            <p className="text-center py-8 text-ink-300 text-sm">Crie lojas primeiro nas Configurações.</p>
          ) : (
            <ul className="divide-y divide-ink-100">
              {stores.map((store) => {
                const assigned = assignedStoreIds.has(store.id)
                const assignment = assignments.find((a) => a.store === store.id)
                return (
                  <li key={store.id} className="flex items-center justify-between px-4 py-3">
                    <span className="text-sm text-ink-700">{store.name}</span>
                    {assigned ? (
                      <button
                        onClick={() => assignment && unassignMutation.mutate(assignment.id)}
                        className="btn-danger text-xs py-1 px-2"
                      >
                        <Trash2 size={13} /> Remover
                      </button>
                    ) : (
                      <button
                        onClick={() => assignMutation.mutate({ groomer: selected.id, store: store.id })}
                        className="btn-secondary text-xs py-1 px-2"
                      >
                        <Plus size={13} /> Atribuir
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
