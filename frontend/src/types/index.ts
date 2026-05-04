export interface User {
  id: number
  username: string
  email: string
  first_name: string
  last_name: string
}

export interface Store {
  id: number
  name: string
  created_at: string
}

export interface Service {
  id: number
  name: string
  created_at: string
}

export interface AnimalService {
  id: number
  service: number
  service_name: string
  price: string | null
}

export interface AnimalEntry {
  id: number
  work_session: number
  animal_name: string
  animal_type: 'dog' | 'cat'
  breed: string
  notes: string
  animal_services: AnimalService[]
}

export interface WorkSession {
  id: number
  date: string
  store: number
  store_name: string
  notes: string
  animals: AnimalEntry[]
  created_at: string
}

export interface WorkSessionListItem {
  id: number
  date: string
  store: number
  store_name: string
  notes: string
  animal_count: number
  created_at: string
}

export interface Breed {
  id: string
  name: string
}

export interface PaginatedResponse<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

// Form types
export interface AnimalServiceForm {
  service: number
  price: string
}

export interface AnimalEntryForm {
  animal_name: string
  animal_type: 'dog' | 'cat'
  breed: string
  notes: string
  animal_services: AnimalServiceForm[]
}
