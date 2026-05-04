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

  // Debounce breed search to avoid an API call on every keystroke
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

  // Sync breed field when input changes
  useEffect(() => {
    setValue('breed', breedSearch)
  }, [breedSearch, setValue])

  function selectBreed(name: string) {
    setBreedSearch(name)
    setDebouncedSearch(name) // bypass debounce on explicit selection
    setBreedOpen(false)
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
                    onClick={() => {
                      field.onChange(t)
                      setBreedSearch('')
                    }}
                    className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-colors ${
                      field.value === t
                        ? 'bg-brand-600 border-brand-600 text-white'
                        : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {t === 'dog' ? '🐶 Cão' : '🐱 Gato'}
                  </button>
                ))}
              </div>
            )}
          />
        </div>
      </div>

      {/* Breed autocomplete */}
      <div className="relative">
        <label className="label">Raça</label>
        <div className="relative">
          <input
            className="input pr-10"
            placeholder="Digite para pesquisar raça..."
            maxLength={50}
            value={breedSearch}
            onChange={(e) => {
              setBreedSearch(e.target.value)
              setBreedOpen(true)
            }}
            onFocus={() => breedSearch.length >= 2 && setBreedOpen(true)}
            onBlur={() => setTimeout(() => setBreedOpen(false), 150)}
          />
          <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
        </div>
        {breedOpen && breedSearch.length >= 2 && (
          <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-52 overflow-y-auto">
            {breedsLoading ? (
              <div className="px-4 py-3 text-sm text-gray-500">A carregar...</div>
            ) : breeds.length === 0 ? (
              <div className="px-4 py-3 text-sm text-gray-500">Nenhuma raça encontrada</div>
            ) : (
              breeds.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onMouseDown={() => selectBreed(b.name)}
                  className="w-full text-left px-4 py-2 text-sm hover:bg-brand-50 hover:text-brand-700"
                >
                  {b.name}
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Services */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="label mb-0">Serviços Realizados</label>
          <button
            type="button"
            onClick={() => append({ service: 0, price: '' })}
            className="btn-secondary text-xs py-1 px-2"
          >
            <Plus size={14} /> Adicionar
          </button>
        </div>

        {fields.length === 0 && (
          <p className="text-sm text-gray-400 py-3 text-center border border-dashed border-gray-200 rounded-lg">
            Nenhum serviço adicionado. Clique em "Adicionar".
          </p>
        )}

        <div className="space-y-2">
          {fields.map((field, idx) => (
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
                    <option value={0} disabled>
                      Selecionar serviço...
                    </option>
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                )}
              />
              <div className="relative w-32">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">
                  €
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  className="input pl-7"
                  {...register(`animal_services.${idx}.price`)}
                />
              </div>
              <button
                type="button"
                onClick={() => remove(idx)}
                className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Notes */}
      <div>
        <label className="label">Observações</label>
        <textarea
          className="input resize-none"
          rows={2}
          placeholder="Comportamento, pedidos especiais, etc."
          {...register('notes', { maxLength: 200 })}
        />
      </div>

      <div className="flex gap-3 pt-2 border-t border-gray-100">
        <button type="button" onClick={onCancel} className="btn-secondary flex-1">
          Cancelar
        </button>
        <button type="submit" disabled={isLoading} className="btn-primary flex-1">
          {isLoading ? 'A guardar...' : 'Guardar Animal'}
        </button>
      </div>
    </form>
  )
}
