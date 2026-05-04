import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Trash2, Store, Scissors } from 'lucide-react'
import { getStores, createStore, deleteStore, getServices, createService, deleteService } from '../api/groomer'
import type { Store as StoreType, Service } from '../types'

function TagSection({
  title,
  icon,
  items,
  placeholder,
  onCreate,
  onDelete,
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
    <div className="card p-6">
      <div className="flex items-center gap-2 mb-4">
        {icon}
        <h2 className="font-semibold text-gray-900">{title}</h2>
        <span className="ml-auto text-xs text-gray-400">{items.length} registados</span>
      </div>

      <div className="flex gap-2 mb-4">
        <input
          className="input flex-1"
          placeholder={placeholder}
          value={input}
          maxLength={50}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
        />
        <button onClick={handleAdd} className="btn-primary px-3">
          <Plus size={16} />
        </button>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-gray-400 text-center py-4 border border-dashed border-gray-200 rounded-lg">
          Nenhum registo. Adicione um acima.
        </p>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between px-3 py-2.5 bg-gray-50 rounded-lg border border-gray-100 group"
            >
              <span className="text-sm font-medium text-gray-800">{item.name}</span>
              <button
                onClick={() => onDelete(item.id)}
                className="opacity-0 group-hover:opacity-100 p-1 text-red-400 hover:text-red-600 transition-all"
              >
                <Trash2 size={15} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function Settings() {
  const qc = useQueryClient()

  const { data: stores = [] } = useQuery<StoreType[]>({ queryKey: ['stores'], queryFn: getStores, staleTime: 1000 * 60 * 5 })
  const { data: services = [] } = useQuery<Service[]>({ queryKey: ['services'], queryFn: getServices, staleTime: 1000 * 60 * 5 })

  const addStore = useMutation({
    mutationFn: createStore,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['stores'] }),
  })
  const removeStore = useMutation({
    mutationFn: deleteStore,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['stores'] }),
  })
  const addService = useMutation({
    mutationFn: createService,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['services'] }),
  })
  const removeService = useMutation({
    mutationFn: deleteService,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['services'] }),
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Configurações</h1>
        <p className="text-sm text-gray-500 mt-0.5">Gerir lojas e lista de serviços</p>
      </div>

      <TagSection
        title="Lojas"
        icon={<Store size={18} className="text-brand-600" />}
        items={stores}
        placeholder="Nome da loja (ex: PetShop Central)"
        onCreate={(name) => addStore.mutate(name)}
        onDelete={(id) => removeStore.mutate(id)}
      />

      <TagSection
        title="Serviços"
        icon={<Scissors size={18} className="text-brand-600" />}
        items={services}
        placeholder="Nome do serviço (ex: Banho e Tosa)"
        onCreate={(name) => addService.mutate(name)}
        onDelete={(id) => removeService.mutate(id)}
      />
    </div>
  )
}
