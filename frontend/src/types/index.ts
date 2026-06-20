export interface User {
  id: number
  username: string
  email: string
  first_name: string
  last_name: string
  is_staff: boolean
}

export interface Store {
  id: number
  name: string
  created_at: string
}

export interface Service {
  id: number
  name: string
  price: string
  is_active: boolean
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
  is_complementary: boolean
  animals: AnimalEntry[]
  total_value: string
  created_at: string
}

export interface WorkSessionListItem {
  id: number
  date: string
  store: number
  store_name: string
  notes: string
  is_complementary: boolean
  animal_count: number
  total_value: string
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
}

export interface AnimalEntryForm {
  animal_name: string
  animal_type: 'dog' | 'cat'
  breed: string
  notes: string
  animal_services: AnimalServiceForm[]
}

// Manager types
export interface GroomerUser {
  id: number
  username: string
  email: string
  first_name: string
  last_name: string
  full_name: string
  is_active: boolean
}

export interface GroomerStoreAssignment {
  id: number
  groomer: number
  groomer_username: string
  groomer_full_name: string
  store: number
  store_name: string
  assigned_at: string
}

export interface ServiceAnalyticsService {
  service_id: number
  service_name: string
  unit_price: string
  count: number
  total_value: string
}

export interface ServiceAnalyticsGroomer {
  service_name: string
  username: string
  full_name: string
  count: number
  total_value: string
  last_date: string | null
}

export interface ServiceAnalyticsResponse {
  filters: { service: string; start_date: string | null; end_date: string | null }
  services: ServiceAnalyticsService[]
  groomers: ServiceAnalyticsGroomer[]
}

export interface MatrixSessionItem {
  id: number
  date: string
  store_name: string
  animal_count: number
  total_value: string
  is_complementary: boolean
}

export interface MatrixGroomer {
  id: number
  username: string
  full_name: string
  sessions_count: number
  animals_count: number
  total_value: string
  sessions: MatrixSessionItem[]
}

export interface MatrixSummary {
  groomers_count: number
  sessions_count: number
  animals_count: number
  total_value: string
}

export interface MatrixResponse {
  range: { start_date: string | null; end_date: string | null }
  summary: MatrixSummary
  groomers: MatrixGroomer[]
}

