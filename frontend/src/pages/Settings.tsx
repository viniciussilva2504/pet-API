import React, { useEffect, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Trash2, Store, Scissors, Percent } from 'lucide-react'
import {
  getStores, createStore, deleteStore,
  getServices, createService, updateService, deleteService,
  getMyAssignments, addMyStore, deleteAssignment,
  getCommissionSettings, updateCommissionSettings,
} from '../api/groomer'
import { useAuthStore } from '../store/authStore'
import type { Store as StoreType, Service, GroomerStoreAssignment, CommissionSettings } from '../types'

function TagSection({
  title, icon, items, placeholder, onCreate, onDelete,
}: {
  title: string
  icon: React.ReactNode
  items: { id: number; name: string }[]
  placeholder: string
  onCreate: (name: string) => void
  onDelete: (id: number) => void
}) {
  const [input, setInput] = useState('')
  function handleAdd() {
    const name = input.trim()
    if (!name) return
    onCreate(name)
    setInput('')
  }
  return (
    <div className="card p-5">
      <div className="flex items-center gap-2 mb-4">
        {icon}
        <h2 className="font-semibold text-ink-900 text-sm">{title}</h2>
        <span className="ml-auto text-xs text-ink-300">{items.length}</span>
      </div>
      <div className="flex gap-2 mb-3">
        <input
          className="input flex-1"
          placeholder={placeholder}
          value={input}
          maxLength={50}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
        />
        <button onClick={handleAdd} className="btn-primary px-3"><Plus size={15} /></button>
      </div>
      {items.length === 0 ? (
        <p className="text-xs text-ink-300 text-center py-4 border border-dashed border-ink-100" style={{ borderRadius: '2px' }}>
          Nenhum registo.
        </p>
      ) : (
        <ul className="space-y-1">
          {items.map((item) => (
            <li key={item.id} className="flex items-center justify-between px-3 py-2 bg-canvas group" style={{ borderRadius: '2px' }}>
              <span className="text-sm text-ink-700">{item.name}</span>
              <button onClick={() => onDelete(item.id)} className="opacity-0 group-hover:opacity-100 p-1 text-bred hover:text-bred-dark transition-all">
                <Trash2 size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function ServiceSection({ services, onAdd, onDelete, onToggle }: {
  services: Service[]
  onAdd: (payload: { name: string; price: string }) => void
  onDelete: (id: number) => void
  onToggle: (id: number, is_active: boolean) => void
}) {
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  function handleAdd() {
    if (!name.trim() || !price) return
    onAdd({ name: name.trim(), price })
    setName('')
    setPrice('')
  }
  return (
    <div className="card p-5">
      <div className="flex items-center gap-2 mb-4">
        <Scissors size={16} className="text-bblue" />
        <h2 className="font-semibold text-ink-900 text-sm">Catalogo de Servicos</h2>
        <span className="ml-auto text-xs text-ink-300">{services.length}</span>
      </div>
      <div className="flex gap-2 mb-3 flex-wrap">
        <input
          className="input flex-1 min-w-32"
          placeholder="Nome do servico"
          value={name}
          maxLength={50}
          onChange={(e) => setName(e.target.value)}
        />
        <div className="relative w-28">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-500 text-sm">€</span>
          <input
            type="number"
            step="0.01"
            min="0"
            placeholder="0.00"
            className="input pl-7"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </div>
        <button onClick={handleAdd} className="btn-primary px-3"><Plus size={15} /></button>
      </div>
      {services.length === 0 ? (
        <p className="text-xs text-ink-300 text-center py-4 border border-dashed border-ink-100" style={{ borderRadius: '2px' }}>Nenhum servico.</p>
      ) : (
        <ul className="space-y-1">
          {services.map((s) => (
            <li key={s.id} className="flex items-center justify-between px-3 py-2 bg-canvas group" style={{ borderRadius: '2px' }}>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onToggle(s.id, !s.is_active)}
                  className={`w-2 h-2 rounded-full flex-shrink-0 ${s.is_active ? 'bg-bblue' : 'bg-ink-300'}`}
                  title={s.is_active ? 'Desativar' : 'Ativar'}
                />
                <span className={`text-sm ${s.is_active ? 'text-ink-700' : 'text-ink-300 line-through'}`}>{s.name}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-bblue">
                  {Number(s.price).toLocaleString('pt-PT', { style: 'currency', currency: 'EUR' })}
                </span>
                <button onClick={() => onDelete(s.id)} className="opacity-0 group-hover:opacity-100 p-1 text-bred hover:text-bred-dark transition-all">
                  <Trash2 size={14} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function GroomerStoresSection({
  assignments, onAdd, onRemove, error,
}: {
  assignments: GroomerStoreAssignment[]
  onAdd: (name: string) => void
  onRemove: (id: number) => void
  error?: string
}) {
  const [input, setInput] = useState('')
  function handleAdd() {
    const name = input.trim()
    if (!name) return
    onAdd(name)
    setInput('')
  }
  return (
    <div className="card p-5">
      <div className="flex items-center gap-2 mb-4">
        <Store size={16} className="text-bblue" />
        <h2 className="font-semibold text-ink-900 text-sm">Minhas Lojas</h2>
        <span className="ml-auto text-xs text-ink-300">{assignments.length}</span>
      </div>
      <div className="flex gap-2 mb-1">
        <input
          className="input flex-1"
          placeholder="Nome da loja"
          value={input}
          maxLength={100}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
        />
        <button onClick={handleAdd} className="btn-primary px-3"><Plus size={15} /></button>
      </div>
      {error && (
        <p className="text-xs text-bred mb-3">{error}</p>
      )}
      {assignments.length === 0 ? (
        <p className="text-xs text-ink-300 text-center py-4 border border-dashed border-ink-100 mt-3" style={{ borderRadius: '2px' }}>
          Nenhuma loja adicionada.
        </p>
      ) : (
        <ul className="space-y-1 mt-3">
          {assignments.map((a) => (
            <li key={a.id} className="flex items-center justify-between px-3 py-2 bg-canvas group" style={{ borderRadius: '2px' }}>
              <span className="text-sm text-ink-700">{a.store_name}</span>
              <button onClick={() => onRemove(a.id)} className="opacity-0 group-hover:opacity-100 p-1 text-bred hover:text-bred-dark transition-all">
                <Trash2 size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function CommissionSection({ settings, onSave, saving }: {
  settings?: CommissionSettings
  onSave: (payload: { normal_rate: string; complementary_rate: string }) => void
  saving: boolean
}) {
  const [normalRate, setNormalRate] = useState('')
  const [complementaryRate, setComplementaryRate] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (settings) {
      setNormalRate(settings.normal_rate)
      setComplementaryRate(settings.complementary_rate)
    }
  }, [settings])

  const dirty = settings
    ? normalRate !== settings.normal_rate || complementaryRate !== settings.complementary_rate
    : false

  function handleSave() {
    onSave({ normal_rate: normalRate, complementary_rate: complementaryRate })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="card p-5">
      <div className="flex items-center gap-2 mb-4">
        <Percent size={16} className="text-bblue" />
        <h2 className="font-semibold text-ink-900 text-sm">Comissões dos Groomers</h2>
      </div>
      <p className="text-xs text-ink-500 mb-4">
        Percentagem do faturamento do dia paga ao groomer. Aplicada automaticamente na Matriz e no export.
      </p>
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div>
          <label className="label">Dia Normal (%)</label>
          <div className="relative">
            <input
              type="number" step="0.01" min="0" max="100"
              className="input pr-7"
              value={normalRate}
              onChange={(e) => setNormalRate(e.target.value)}
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-500 text-sm">%</span>
          </div>
        </div>
        <div>
          <label className="label">Dia Complementar (%)</label>
          <div className="relative">
            <input
              type="number" step="0.01" min="0" max="100"
              className="input pr-7"
              value={complementaryRate}
              onChange={(e) => setComplementaryRate(e.target.value)}
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-500 text-sm">%</span>
          </div>
        </div>
      </div>
      <button
        onClick={handleSave}
        disabled={!dirty || saving}
        className="btn-primary text-sm disabled:opacity-40"
      >
        {saved ? 'Guardado ✓' : 'Guardar'}
      </button>
    </div>
  )
}

export default function Settings() {
  const qc = useQueryClient()
  const isStaff = useAuthStore((s) => s.isStaff)

  const { data: stores = [] } = useQuery<StoreType[]>({ queryKey: ['stores'], queryFn: getStores, staleTime: 1000 * 60 * 5 })
  const { data: services = [] } = useQuery<Service[]>({ queryKey: ['services'], queryFn: getServices, staleTime: 1000 * 60 * 5 })
  const { data: myAssignments = [] } = useQuery<GroomerStoreAssignment[]>({
    queryKey: ['my-assignments'],
    queryFn: getMyAssignments,
    enabled: !isStaff,
    staleTime: 1000 * 60 * 5,
  })
  const { data: commissionSettings } = useQuery<CommissionSettings>({
    queryKey: ['commission-settings'],
    queryFn: getCommissionSettings,
    enabled: isStaff,
    staleTime: 1000 * 60,
  })

  const addStore = useMutation({ mutationFn: createStore, onSuccess: () => qc.invalidateQueries({ queryKey: ['stores'] }) })
  const removeStore = useMutation({ mutationFn: deleteStore, onSuccess: () => qc.invalidateQueries({ queryKey: ['stores'] }) })
  const addService = useMutation({ mutationFn: createService, onSuccess: () => qc.invalidateQueries({ queryKey: ['services'] }) })
  const removeService = useMutation({ mutationFn: deleteService, onSuccess: () => qc.invalidateQueries({ queryKey: ['services'] }) })
  const toggleService = useMutation({
    mutationFn: ({ id, is_active }: { id: number; is_active: boolean }) => updateService(id, { is_active }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['services'] }),
  })
  const addMyStoreMutation = useMutation({
    mutationFn: addMyStore,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['my-assignments'] }),
  })
  const removeMyStore = useMutation({
    mutationFn: deleteAssignment,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['my-assignments'] }),
  })
  const saveCommission = useMutation({
    mutationFn: updateCommissionSettings,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['commission-settings'] }),
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">
          {isStaff ? 'Configuracoes' : 'Configuracoes'}
        </h1>
        <p className="text-sm text-ink-500 mt-0.5">
          {isStaff ? 'Gerir lojas e catalogo de servicos.' : 'Gerir as suas lojas e consultar servicos.'}
        </p>
      </div>

      {isStaff ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <TagSection
            title="Lojas"
            icon={<Store size={16} className="text-bblue" />}
            items={stores}
            placeholder="Nome da loja"
            onCreate={(name) => addStore.mutate(name)}
            onDelete={(id) => removeStore.mutate(id)}
          />
          <ServiceSection
            services={services}
            onAdd={(p) => addService.mutate(p)}
            onDelete={(id) => removeService.mutate(id)}
            onToggle={(id, is_active) => toggleService.mutate({ id, is_active })}
          />
          <CommissionSection
            settings={commissionSettings}
            onSave={(p) => saveCommission.mutate(p)}
            saving={saveCommission.isPending}
          />
        </div>
      ) : (
        /* Groomer view: my stores + read-only service list */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* My Stores */}
          <GroomerStoresSection
            assignments={myAssignments}
            onAdd={(name) => addMyStoreMutation.mutate(name)}
            onRemove={(id) => removeMyStore.mutate(id)}
            error={addMyStoreMutation.error instanceof Error ? addMyStoreMutation.error.message : undefined}
          />
          {/* Services catalog (read-only) */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4">
              <Scissors size={16} className="text-bblue" />
              <h2 className="font-semibold text-ink-900 text-sm">Servicos</h2>
              <span className="ml-auto text-xs text-ink-300">{services.length}</span>
            </div>
            {services.length === 0 ? (
              <p className="text-xs text-ink-300 text-center py-4 border border-dashed border-ink-100" style={{ borderRadius: '2px' }}>Nenhum servico cadastrado.</p>
            ) : (
              <ul className="space-y-1">
                {services.map((s) => (
                  <li key={s.id} className="flex items-center justify-between px-3 py-2 bg-canvas" style={{ borderRadius: '2px' }}>
                    <span className="text-sm text-ink-700">{s.name}</span>
                    <span className="text-xs font-semibold text-bblue">
                      {Number(s.price).toLocaleString('pt-PT', { style: 'currency', currency: 'EUR' })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
