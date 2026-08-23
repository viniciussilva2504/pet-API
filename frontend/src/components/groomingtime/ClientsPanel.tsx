import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Plus, ChevronDown, ChevronRight, Trash2, Dog, Cat, Phone, Mail, Search } from 'lucide-react'
import {
  createGtClient, deleteGtClient, createGtPet, deleteGtPet,
} from '../../api/groomingtime'
import type { GtClient, AnimalKind } from '../../types'

interface PetForm {
  name: string
  animal_type: AnimalKind
  breed: string
  birth_date: string
}

function PetRow({ pet }: { pet: GtClient['pets'][number] }) {
  const qc = useQueryClient()
  const removePet = useMutation({
    mutationFn: () => deleteGtPet(pet.id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['gt-clients'] }),
  })
  const Icon = pet.animal_type === 'cat' ? Cat : Dog
  return (
    <li className="flex items-center justify-between px-3 py-2 bg-canvas group" style={{ borderRadius: '2px' }}>
      <div className="flex items-center gap-2 min-w-0">
        <Icon size={14} className="text-bblue shrink-0" />
        <span className="text-sm text-ink-700 truncate">{pet.name}</span>
        {pet.breed && <span className="text-xs text-ink-300 truncate">· {pet.breed}</span>}
      </div>
      <button
        onClick={() => { if (confirm(`Remover ${pet.name}?`)) removePet.mutate() }}
        className="opacity-0 group-hover:opacity-100 p-1 text-bred hover:text-bred-dark transition-all shrink-0"
      >
        <Trash2 size={13} />
      </button>
    </li>
  )
}

function AddPetForm({ clientId, onDone }: { clientId: number; onDone: () => void }) {
  const qc = useQueryClient()
  const { register, handleSubmit, reset } = useForm<PetForm>({
    defaultValues: { name: '', animal_type: 'dog', breed: '', birth_date: '' },
  })
  const addPet = useMutation({
    mutationFn: (d: PetForm) => createGtPet({
      client: clientId, name: d.name, animal_type: d.animal_type,
      breed: d.breed, birth_date: d.birth_date || null,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['gt-clients'] })
      reset()
      onDone()
    },
  })
  return (
    <form
      onSubmit={handleSubmit((d) => addPet.mutate(d))}
      className="flex flex-wrap gap-2 mt-2 p-2 bg-canvas" style={{ borderRadius: '2px' }}
    >
      <input className="input flex-1 min-w-24" placeholder="Nome do pet" {...register('name', { required: true })} />
      <select className="input w-24" {...register('animal_type')}>
        <option value="dog">Cão</option>
        <option value="cat">Gato</option>
      </select>
      <input className="input flex-1 min-w-24" placeholder="Raça" {...register('breed')} />
      <input type="date" className="input w-36" {...register('birth_date')} />
      <button type="submit" disabled={addPet.isPending} className="btn-primary px-3"><Plus size={14} /></button>
    </form>
  )
}

function ClientRow({ c }: { c: GtClient }) {
  const qc = useQueryClient()
  const [expanded, setExpanded] = useState(false)
  const [addingPet, setAddingPet] = useState(false)

  const removeClient = useMutation({
    mutationFn: () => deleteGtClient(c.id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['gt-clients'] }),
  })

  return (
    <div className="border-b border-gray-100 last:border-b-0">
      <div className="flex items-center px-5 py-3 gap-3 group">
        <button onClick={() => setExpanded((v) => !v)} className="text-ink-300 hover:text-ink-700 shrink-0">
          {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        </button>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-ink-900">{c.name}</p>
          <p className="text-xs text-ink-500 flex items-center gap-3 mt-0.5">
            <span className="flex items-center gap-1"><Phone size={11} />{c.phone}</span>
            {c.email && <span className="flex items-center gap-1"><Mail size={11} />{c.email}</span>}
          </p>
        </div>
        <div className="text-right shrink-0 hidden sm:block">
          <p className="text-xs text-ink-500">{c.pets_count} pet{c.pets_count !== 1 ? 's' : ''} · {c.appointments_count} atendimento{c.appointments_count !== 1 ? 's' : ''}</p>
          <p className="text-xs font-semibold text-bblue">{Number(c.total_spent).toLocaleString('pt-PT', { style: 'currency', currency: 'EUR' })}</p>
        </div>
        <button
          onClick={() => { if (confirm(`Remover cliente ${c.name} e todos os seus pets?`)) removeClient.mutate() }}
          className="opacity-0 group-hover:opacity-100 p-2 text-bred hover:bg-bred-light transition-all shrink-0"
          style={{ borderRadius: '2px' }}
        >
          <Trash2 size={15} />
        </button>
      </div>

      {expanded && (
        <div className="px-5 pb-4 pl-12">
          {c.notes && <p className="text-xs text-ink-500 italic mb-2">{c.notes}</p>}
          {c.pets.length === 0 ? (
            <p className="text-xs text-ink-300 mb-1">Sem pets cadastrados.</p>
          ) : (
            <ul className="space-y-1">
              {c.pets.map((p) => <PetRow key={p.id} pet={p} />)}
            </ul>
          )}
          {addingPet ? (
            <AddPetForm clientId={c.id} onDone={() => setAddingPet(false)} />
          ) : (
            <button onClick={() => setAddingPet(true)} className="btn-secondary text-xs mt-2">
              <Plus size={13} /> Adicionar Pet
            </button>
          )}
        </div>
      )}
    </div>
  )
}

interface ClientForm {
  name: string
  phone: string
  email: string
  notes: string
}

function NewClientForm() {
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const { register, handleSubmit, reset } = useForm<ClientForm>({
    defaultValues: { name: '', phone: '', email: '', notes: '' },
  })
  const addClient = useMutation({
    mutationFn: (d: ClientForm) => createGtClient(d),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['gt-clients'] })
      reset()
      setOpen(false)
    },
  })

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="btn-primary text-sm">
        <Plus size={15} /> Novo Cliente
      </button>
    )
  }

  return (
    <form onSubmit={handleSubmit((d) => addClient.mutate(d))} className="card p-4 flex flex-wrap gap-2 items-end">
      <div className="flex-1 min-w-32">
        <label className="label">Nome *</label>
        <input className="input" {...register('name', { required: true })} />
      </div>
      <div className="flex-1 min-w-32">
        <label className="label">Telefone *</label>
        <input className="input" {...register('phone', { required: true })} />
      </div>
      <div className="flex-1 min-w-32">
        <label className="label">E-mail</label>
        <input type="email" className="input" {...register('email')} />
      </div>
      <div className="flex-1 min-w-32">
        <label className="label">Observações</label>
        <input className="input" {...register('notes')} />
      </div>
      <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Cancelar</button>
      <button type="submit" disabled={addClient.isPending} className="btn-primary">
        {addClient.isPending ? 'A criar...' : 'Guardar'}
      </button>
    </form>
  )
}

export default function ClientsPanel({
  clients, search, onSearchChange,
}: {
  clients: GtClient[]
  search: string
  onSearchChange: (v: string) => void
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="relative flex-1 min-w-48 max-w-sm">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-300" />
          <input
            className="input pl-8"
            placeholder="Procurar cliente ou pet..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
        <NewClientForm />
      </div>

      {clients.length === 0 ? (
        <div className="card p-12 text-center">
          <Dog size={40} className="mx-auto text-ink-100 mb-4" />
          <p className="text-ink-500 font-medium">Ainda sem clientes cadastrados</p>
          <p className="text-sm text-ink-300 mt-1">Clique em "Novo Cliente" para começar.</p>
        </div>
      ) : (
        <div className="card">
          {clients.map((c) => <ClientRow key={c.id} c={c} />)}
        </div>
      )}
    </div>
  )
}
