import { useEffect, useRef, useState } from 'react'
import { useForm, useFieldArray, Controller } from 'react-hook-form'
import { useQuery } from '@tanstack/react-query'
import { Plus, Trash2, Search } from 'lucide-react'
import { getServices } from '../api/groomer'
import { getBreeds } from '../api/breeds'
import type { AnimalEntryForm, Service } from '../types'

interface Props {
  initial?: AnimalEntryForm
  onSubmit: (data: AnimalEntryForm) => void
  onCancel: () => void
  isLoading?: boolean
}

const EMPTY: AnimalEntryForm = {
  animal_name: '',
  animal_type: 'dog',
  breed: '',
  notes: '',
  animal_services: [],
}

export default function AnimalForm({ initial, onSubmit, onCancel, isLoading }: Props) {
  const { register, control, handleSubmit, watch, setValue } = useForm<AnimalEntryForm>({
    defaultValues: initial ?? EMPTY,
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'animal_services' })

  const animalType = watch('animal_type')
  const [breedSearch, setBreedSearch] = useState(initial?.breed ?? '')
  const [debouncedSearch, setDebouncedSearch] = useState(initial?.breed ?? '')
  const [breedOpen, setBreedOpen] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const { data: services = [] } = useQuery<Service[]>({
    queryKey: ['services'],
    queryFn: getServices,
    staleTime: 1000 * 60 * 5,
  })

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => setDebouncedSearch(breedSearch), 300)
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
  }, [breedSearch])

  const { data: breeds = [], isFetching: breedsLoading } = useQuery({
    queryKey: ['breeds', animalType, debouncedSearch],
    queryFn: () => getBreeds(animalType, debouncedSearch),
    enabled: debouncedSearch.length >= 2,
    staleTime: 1000 * 60 * 10,
  })

  useEffect(() => {
    setValue('breed', breedSearch)
  }, [breedSearch, setValue])

  function selectBreed(name: string) {
    setBreedSearch(name)
    setDebouncedSearch(name)
    setBreedOpen(false)
  }

  // Find service price for display
  function servicePrice(serviceId: number) {
    const s = services.find((sv) => sv.id === serviceId)
    return s ? Number(s.price).toLocaleString('pt-PT', { style: 'currency', currency: 'EUR' }) : ''
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {/* Name + type */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Nome do Animal *</label>
          <input
            className="input"
            placeholder="ex: Bolinha"
            {...register('animal_name', { required: true, maxLength: 50 })}
          />
        </div>
        <div>
          <label className="label">Tipo *</label>
          <Controller
            control={control}
            name="animal_type"
            render={({ field }) => (
              <div className="flex gap-2 mt-1">
                {(['dog', 'cat'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => { field.onChange(t); setBreedSearch('') }}
                    className="flex-1 py-2 text-sm font-medium transition-colors border"
                    style={{
                      borderRadius: '2px',
                      background: field.value === t ? '#111111' : '#fff',
                      color: field.value === t ? '#fff' : '#444',
                      borderColor: field.value === t ? '#111111' : '#ddd',
                    }}
                  >
                    {t === 'dog' ? 'Cao' : 'Gato'}
                  </button>
                ))}
              </div>
            )}
          />
        </div>
      </div>

      {/* Breed autocomplete */}
      <div className="relative">
        <label className="label">Raca</label>
        <div className="relative">
          <input
            className="input pr-10"
            placeholder="Digite para pesquisar raca..."
            maxLength={50}
            value={breedSearch}
            onChange={(e) => { setBreedSearch(e.target.value); setBreedOpen(true) }}
            onFocus={() => breedSearch.length >= 2 && setBreedOpen(true)}
            onBlur={() => setTimeout(() => setBreedOpen(false), 150)}
          />
          <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-300" />
        </div>
        {breedOpen && breedSearch.length >= 2 && (
          <div className="absolute z-10 w-full mt-1 bg-surface border border-ink-100 shadow-card max-h-52 overflow-y-auto" style={{ borderRadius: '2px' }}>
            {breedsLoading ? (
              <div className="px-4 py-3 text-sm text-ink-500">A carregar...</div>
            ) : breeds.length === 0 ? (
              <div className="px-4 py-3 text-sm text-ink-500">Nenhuma raca encontrada</div>
            ) : (
              breeds.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onMouseDown={() => selectBreed(b.name)}
                  className="w-full text-left px-4 py-2 text-sm hover:bg-bblue-light hover:text-bblue transition-colors"
                >
                  {b.name}
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Services — price is fixed, groomer only selects */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="label mb-0">Servicos Realizados</label>
          <button
            type="button"
            onClick={() => append({ service: 0 })}
            className="btn-secondary text-xs py-1 px-2"
          >
            <Plus size={14} /> Adicionar
          </button>
        </div>

        {fields.length === 0 && (
          <p className="text-sm text-ink-300 py-3 text-center border border-dashed border-ink-100" style={{ borderRadius: '2px' }}>
            Nenhum servico adicionado.
          </p>
        )}

        <div className="space-y-2">
          {fields.map((field, idx) => {
            const selectedServiceId = watch(`animal_services.${idx}.service`)
            const priceDisplay = selectedServiceId ? servicePrice(Number(selectedServiceId)) : ''
            return (
              <div key={field.id} className="flex gap-2 items-center">
                <Controller
                  control={control}
                  name={`animal_services.${idx}.service`}
                  rules={{ required: true, min: 1 }}
                  render={({ field: f }) => (
                    <select
                      {...f}
                      value={f.value}
                      onChange={(e) => f.onChange(Number(e.target.value))}
                      className="input flex-1"
                    >
                      <option value={0} disabled>Selecionar servico...</option>
                      {services.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  )}
                />
                {/* Price display only — not editable */}
                {priceDisplay && (
                  <span className="text-sm font-semibold text-bblue w-24 text-right shrink-0">
                    {priceDisplay}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => remove(idx)}
                  className="p-2 text-bred hover:bg-bred-light transition-colors"
                  style={{ borderRadius: '2px' }}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            )
          })}
        </div>
      </div>

      {/* Notes */}
      <div>
        <label className="label">Observacoes</label>
        <textarea
          className="input resize-none"
          rows={2}
          placeholder="Comportamento, pedidos especiais, etc."
          {...register('notes', { maxLength: 200 })}
        />
      </div>

      <div className="flex gap-3 pt-2 border-t border-ink-100">
        <button type="button" onClick={onCancel} className="btn-secondary flex-1">Cancelar</button>
        <button type="submit" disabled={isLoading} className="btn-primary flex-1">
          {isLoading ? 'A guardar...' : 'Guardar Animal'}
        </button>
      </div>
    </form>
  )
}
