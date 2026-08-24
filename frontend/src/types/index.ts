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
  commission_rate: string
  commission_value: string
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
  commission_rate: string
  commission_value: string
  created_at: string
}

export interface CommissionSettings {
  normal_rate: string
  complementary_rate: string
  updated_at: string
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
  commission_rate: string
  commission_value: string
}

export interface MatrixGroomer {
  id: number
  username: string
  full_name: string
  sessions_count: number
  animals_count: number
  total_value: string
  total_commission: string
  sessions: MatrixSessionItem[]
}

export interface MatrixSummary {
  groomers_count: number
  sessions_count: number
  animals_count: number
  total_value: string
  total_commission: string
}

export interface MatrixResponse {
  range: { start_date: string | null; end_date: string | null }
  commission_rates: { normal_rate: string; complementary_rate: string }
  summary: MatrixSummary
  groomers: MatrixGroomer[]
}

// ---------------------------------------------------------------- GroomingTime

export type AnimalKind = 'dog' | 'cat'

export interface GtPet {
  id: number
  client: number
  client_name: string
  name: string
  animal_type: AnimalKind
  breed: string
  birth_date: string | null
  notes: string
  created_at: string
}

export interface GtClient {
  id: number
  name: string
  phone: string
  email: string
  notes: string
  pets: GtPet[]
  pets_count: number
  appointments_count: number
  total_spent: string
  last_visit: string | null
  created_at: string
}

export type AppointmentStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled'

export type ServiceStep =
  | 'waiting' | 'preparation' | 'bath' | 'drying' | 'brushing' | 'cutting' | 'finishing' | 'completed'

export interface GtAppointment {
  id: number
  pet: number
  pet_name: string
  pet_breed: string
  pet_animal_type: AnimalKind
  client_id: number
  client_name: string
  client_phone: string
  store: number | null
  store_name: string | null
  groomer: number | null
  groomer_name: string | null
  scheduled_time: string
  estimated_duration: number
  price: string
  status: AppointmentStatus
  status_display: string
  current_step: ServiceStep
  step_display: string
  started_at: string | null
  estimated_end_time: string | null
  finished_at: string | null
  notification_sent: boolean
  notes: string
  created_at: string
  updated_at: string
}

export type MessageChannel = 'whatsapp' | 'sms' | 'phone' | 'email' | 'in_person' | 'other'
export type MessageDirection = 'outbound' | 'inbound'

export interface GtMessage {
  id: number
  client: number
  client_name: string
  appointment: number | null
  sender: number | null
  sender_name: string
  channel: MessageChannel
  channel_display: string
  direction: MessageDirection
  body: string
  created_at: string
}

export interface GtSummary {
  totals: {
    clients: number
    pets: number
    appointments: number
    completed: number
    revenue_total: string
  }
  upcoming: GtAppointment[]
  in_progress: GtAppointment[]
  recent_history: GtAppointment[]
}

export interface GtPerformanceMonthly {
  month: string // 'YYYY-MM'
  count: number
  revenue: string
}

export interface GtPerformanceDaily {
  date: string // 'YYYY-MM-DD'
  groomer_id: number | null
  groomer_name: string | null
  count: number
  revenue: string
}

export interface GtPerformanceGroomerOption {
  id: number
  full_name: string
}

export interface GtPerformanceResponse {
  filters: { groomer: number | null; start_date: string | null; end_date: string | null }
  is_manager: boolean
  monthly: GtPerformanceMonthly[]
  daily: GtPerformanceDaily[]
  groomers: GtPerformanceGroomerOption[]
}

