import client from './client'
import type {
  Store,
  Service,
  WorkSession,
  WorkSessionListItem,
  AnimalEntry,
  AnimalEntryForm,
  PaginatedResponse,
  MatrixResponse,
  GroomerStoreAssignment,
  ServiceAnalyticsResponse,
  CommissionSettings,
} from '../types'

// Stores
export const getStores = () =>
  client.get<PaginatedResponse<Store>>('/stores/').then((r) => r.data.results)
export const createStore = (name: string) =>
  client.post<Store>('/stores/', { name }).then((r) => r.data)
export const deleteStore = (id: number) => client.delete(`/stores/${id}/`)

// Services
export const getServices = () =>
  client.get<PaginatedResponse<Service>>('/services/').then((r) => r.data.results)
export const createService = (payload: { name: string; price: string }) =>
  client.post<Service>('/services/', payload).then((r) => r.data)
export const updateService = (id: number, payload: { name?: string; price?: string; is_active?: boolean }) =>
  client.patch<Service>(`/services/${id}/`, payload).then((r) => r.data)
export const deleteService = (id: number) => client.delete(`/services/${id}/`)

// Work Sessions
export const getSessions = (params?: { start_date?: string; end_date?: string; store?: number }) =>
  client.get<PaginatedResponse<WorkSessionListItem>>('/sessions/', { params }).then((r) => r.data.results)
export const getSession = (id: number) =>
  client.get<WorkSession>(`/sessions/${id}/`).then((r) => r.data)
export const createSession = (payload: { date: string; store: number; notes?: string; is_complementary?: boolean }) =>
  client.post<WorkSession>('/sessions/', payload).then((r) => r.data)
export const updateSession = (id: number, payload: { date?: string; store?: number; notes?: string; is_complementary?: boolean }) =>
  client.patch<WorkSession>(`/sessions/${id}/`, payload).then((r) => r.data)
export const deleteSession = (id: number) => client.delete(`/sessions/${id}/`)
export const exportSessions = (params?: { start_date?: string; end_date?: string; store?: number; groomer?: number; groomer_name?: string }) =>
  client.get('/sessions/export/', { params, responseType: 'blob' }).then((r) => r.data as Blob)

// Animal Entries
export const getAnimals = (sessionId: number) =>
  client.get<PaginatedResponse<AnimalEntry>>('/animals/', { params: { session: sessionId } }).then((r) => r.data.results)
export const createAnimal = (sessionId: number, payload: AnimalEntryForm) =>
  client.post<AnimalEntry>('/animals/', { ...payload, work_session: sessionId }).then((r) => r.data)
export const updateAnimal = (id: number, payload: AnimalEntryForm) =>
  client.put<AnimalEntry>(`/animals/${id}/`, payload).then((r) => r.data)
export const deleteAnimal = (id: number) => client.delete(`/animals/${id}/`)

// Manager Matrix
export const getManagerMatrix = (params?: { start_date?: string; end_date?: string }) =>
  client.get<MatrixResponse>('/matrix/', { params }).then((r) => r.data)

// Groomer Store Assignments
export const getAssignments = (groomerId?: number) =>
  client.get<PaginatedResponse<GroomerStoreAssignment>>('/assignments/', {
    params: groomerId ? { groomer: groomerId } : {},
  }).then((r) => r.data.results)
export const getMyAssignments = () =>
  client.get<PaginatedResponse<GroomerStoreAssignment>>('/assignments/').then((r) => r.data.results)
export const addMyStore = (name: string) =>
  client.post<GroomerStoreAssignment>('/assignments/add-store/', { name }).then((r) => r.data)
export const createAssignment = (groomer: number, store: number) =>
  client.post<GroomerStoreAssignment>('/assignments/', { groomer, store }).then((r) => r.data)
export const deleteAssignment = (id: number) => client.delete(`/assignments/${id}/`)

// Service Analytics
export const getServiceAnalytics = (params?: { service?: string; start_date?: string; end_date?: string }) =>
  client.get<ServiceAnalyticsResponse>('/analytics/services/', { params }).then((r) => r.data)

// Commission Settings
export const getCommissionSettings = () =>
  client.get<CommissionSettings>('/commission-settings/').then((r) => r.data)
export const updateCommissionSettings = (payload: { normal_rate?: string; complementary_rate?: string }) =>
  client.patch<CommissionSettings>('/commission-settings/', payload).then((r) => r.data)
