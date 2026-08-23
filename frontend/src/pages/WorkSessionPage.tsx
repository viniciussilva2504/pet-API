import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Plus, Pencil, Trash2, Download } from 'lucide-react'
import { getSession, createAnimal, updateAnimal, deleteAnimal, exportSessions } from '../api/groomer'
import AnimalForm from '../components/AnimalForm'
import type { AnimalEntry, AnimalEntryForm } from '../types'

function toForm(animal: AnimalEntry): AnimalEntryForm {
  return {
    animal_name: animal.animal_name,
    animal_type: animal.animal_type,
    breed: animal.breed,
    notes: animal.notes,
    animal_services: animal.animal_services.map((s) => ({
      service: s.service,
      price: s.price ?? '',
    })),
  }
}

export default function WorkSessionPage() {
  const { id } = useParams<{ id: string }>()
  const sessionId = Number(id)
  const navigate = useNavigate()
  const qc = useQueryClient()

  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<AnimalEntry | null>(null)

  const { data: session, isLoading } = useQuery({
    queryKey: ['session', sessionId],
    queryFn: () => getSession(sessionId),
  })

  const createMutation = useMutation({
    mutationFn: (data: AnimalEntryForm) => createAnimal(sessionId, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['session', sessionId] })
      setShowForm(false)
    },
  })

  const updateMutation = useMutation({
    mutationFn: (data: AnimalEntryForm) => {
      if (!editing) return Promise.reject(new Error('No animal selected for editing'))
      return updateAnimal(editing.id, data)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['session', sessionId] })
      setEditing(null)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: deleteAnimal,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['session', sessionId] }),
  })

  async function handleExportDay() {
    if (!session) return
    const blob = await exportSessions({ start_date: session.date, end_date: session.date })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `listagem-${session.date}.xlsx`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (isLoading) return <div className="py-12 text-center text-gray-400">A carregar...</div>
  if (!session) return <div className="py-12 text-center text-gray-400">Sessão não encontrada.</div>

  const dateFormatted = new Date(session.date + 'T12:00:00').toLocaleDateString('pt-PT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-2"
          >
            <ArrowLeft size={15} /> Voltar
          </button>
          <h1 className="text-2xl font-bold text-gray-900 capitalize">
            {dateFormatted}
            {session.is_complementary && (
              <span className="ml-2 align-middle text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                complementar
              </span>
            )}
          </h1>
          <p className="text-gray-500 text-sm mt-0.5">
            🏪 {session.store_name} · {session.animals.length} animal
            {session.animals.length !== 1 ? 'is' : ''}
            {' · '}
            {Number(session.total_value).toLocaleString('pt-PT', { style: 'currency', currency: 'EUR' })}
            {Number(session.commission_value) > 0 && (
              <span className="text-amber-700">
                {' · comissão '}
                {Number(session.commission_value).toLocaleString('pt-PT', { style: 'currency', currency: 'EUR' })}
                {' '}({session.commission_rate}%)
              </span>
            )}
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <button onClick={handleExportDay} className="btn-secondary">
            <Download size={16} /> Exportar dia
          </button>
          <button onClick={() => setShowForm(true)} className="btn-primary">
            <Plus size={16} /> Adicionar Animal
          </button>
        </div>
      </div>

      {/* Animal list */}
      {session.animals.length === 0 && !showForm ? (
        <div className="card p-12 text-center">
          <p className="text-gray-500 font-medium">Ainda sem animais registados</p>
          <p className="text-sm text-gray-400 mt-1">Clique em "Adicionar Animal" para começar.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {session.animals.map((animal) => (
            <div key={animal.id} className="card p-5">
              {editing?.id === animal.id ? (
                <div>
                  <h3 className="font-semibold text-gray-700 mb-4">Editar Animal</h3>
                  <AnimalForm
                    initial={toForm(animal)}
                    onSubmit={(data) => updateMutation.mutate(data)}
                    onCancel={() => setEditing(null)}
                    isLoading={updateMutation.isPending}
                  />
                </div>
              ) : (
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-lg">{animal.animal_type === 'dog' ? '🐶' : '🐱'}</span>
                      <span className="font-semibold text-gray-900 text-lg">{animal.animal_name}</span>
                      {animal.breed && (
                        <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                          {animal.breed}
                        </span>
                      )}
                    </div>

                    {animal.animal_services.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {animal.animal_services.map((svc) => (
                          <span
                            key={svc.id}
                            className="inline-flex items-center gap-1 bg-brand-50 text-brand-700 text-xs font-medium px-2.5 py-1 rounded-full border border-brand-100"
                          >
                            {svc.service_name}
                            {svc.price && (
                              <span className="text-brand-500">
                                · {parseFloat(svc.price).toFixed(2)} €
                              </span>
                            )}
                          </span>
                        ))}
                      </div>
                    )}

                    {animal.notes && (
                      <p className="mt-2 text-sm text-gray-500 italic">📝 {animal.notes}</p>
                    )}
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button
                      onClick={() => setEditing(animal)}
                      className="p-2 text-gray-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Eliminar ${animal.animal_name}?`)) {
                          deleteMutation.mutate(animal.id)
                        }
                      }}
                      className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Inline add form */}
      {showForm && (
        <div className="card p-5">
          <h3 className="font-semibold text-gray-700 mb-4">Novo Animal</h3>
          <AnimalForm
            onSubmit={(data) => createMutation.mutate(data)}
            onCancel={() => setShowForm(false)}
            isLoading={createMutation.isPending}
          />
        </div>
      )}
    </div>
  )
}
