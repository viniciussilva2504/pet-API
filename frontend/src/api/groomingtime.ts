import client from './client'
import type {
  GtClient, GtPet, GtAppointment, GtMessage, GtSummary, GtPerformanceResponse,
  PaginatedResponse, AnimalKind, MessageChannel, MessageDirection,
} from '../types'

// Clients (cadastro)
export const getGtClients = (params?: { search?: string }) =>
  client.get<PaginatedResponse<GtClient>>('/groomingtime/clients/', { params }).then((r) => r.data.results)
export const getGtClient = (id: number) =>
  client.get<GtClient>(`/groomingtime/clients/${id}/`).then((r) => r.data)
export const createGtClient = (payload: { name: string; phone: string; email?: string; notes?: string }) =>
  client.post<GtClient>('/groomingtime/clients/', payload).then((r) => r.data)
export const updateGtClient = (id: number, payload: Partial<{ name: string; phone: string; email: string; notes: string }>) =>
  client.patch<GtClient>(`/groomingtime/clients/${id}/`, payload).then((r) => r.data)
export const deleteGtClient = (id: number) => client.delete(`/groomingtime/clients/${id}/`)

// Pets (cadastro)
export const getGtPets = (clientId?: number) =>
  client.get<PaginatedResponse<GtPet>>('/groomingtime/pets/', { params: clientId ? { client: clientId } : {} }).then((r) => r.data.results)
export const createGtPet = (payload: { client: number; name: string; animal_type: AnimalKind; breed?: string; birth_date?: string | null; notes?: string }) =>
  client.post<GtPet>('/groomingtime/pets/', payload).then((r) => r.data)
export const updateGtPet = (id: number, payload: Partial<{ name: string; animal_type: AnimalKind; breed: string; birth_date: string | null; notes: string }>) =>
  client.patch<GtPet>(`/groomingtime/pets/${id}/`, payload).then((r) => r.data)
export const deleteGtPet = (id: number) => client.delete(`/groomingtime/pets/${id}/`)

// Appointments (controle)
export const getGtAppointments = (params?: { status?: string; client?: number; pet?: number; start_date?: string; end_date?: string }) =>
  client.get<PaginatedResponse<GtAppointment>>('/groomingtime/appointments/', { params }).then((r) => r.data.results)
export const createGtAppointment = (payload: {
  pet: number; store?: number | null; scheduled_time: string; estimated_duration: number; price: string; notes?: string
}) =>
  client.post<GtAppointment>('/groomingtime/appointments/', payload).then((r) => r.data)
export const updateGtAppointment = (id: number, payload: Partial<{
  scheduled_time: string; estimated_duration: number; price: string; store: number | null; notes: string
}>) =>
  client.patch<GtAppointment>(`/groomingtime/appointments/${id}/`, payload).then((r) => r.data)
export const deleteGtAppointment = (id: number) => client.delete(`/groomingtime/appointments/${id}/`)
export const startGtAppointment = (id: number, estimated_duration?: number) =>
  client.post<GtAppointment>(`/groomingtime/appointments/${id}/start/`, { estimated_duration }).then((r) => r.data)
export const setGtAppointmentStep = (id: number, step: string) =>
  client.post<GtAppointment>(`/groomingtime/appointments/${id}/set-step/`, { step }).then((r) => r.data)
export const finishGtAppointment = (id: number) =>
  client.post<GtAppointment>(`/groomingtime/appointments/${id}/finish/`).then((r) => r.data)
export const cancelGtAppointment = (id: number) =>
  client.post<GtAppointment>(`/groomingtime/appointments/${id}/cancel/`).then((r) => r.data)
export const notifyGtClient = (id: number, payload: { template?: string; body?: string; channel?: MessageChannel }) =>
  client.post<{ appointment: GtAppointment; message: GtMessage }>(`/groomingtime/appointments/${id}/notify/`, payload).then((r) => r.data)

// Messages (mensageria)
export const getGtMessages = (clientId?: number) =>
  client.get<PaginatedResponse<GtMessage>>('/groomingtime/messages/', { params: clientId ? { client: clientId } : {} }).then((r) => r.data.results)
export const createGtMessage = (payload: { client: number; appointment?: number | null; channel: MessageChannel; direction: MessageDirection; body: string }) =>
  client.post<GtMessage>('/groomingtime/messages/', payload).then((r) => r.data)

// Consolidated summary (historiografia)
export const getGtSummary = () =>
  client.get<GtSummary>('/groomingtime/summary/').then((r) => r.data)

// Performance — dados de atendimento por profissional/data
export const getGtPerformance = (params?: { groomer?: number; start_date?: string; end_date?: string }) =>
  client.get<GtPerformanceResponse>('/groomingtime/performance/', { params }).then((r) => r.data)
