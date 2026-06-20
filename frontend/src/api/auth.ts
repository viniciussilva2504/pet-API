import client from './client'
import type { User, GroomerUser } from '../types'

export async function login(username: string, password: string) {
  const { data } = await client.post('/auth/token/', { username, password })
  return data as { access: string; refresh: string }
}

export async function register(payload: {
  username: string
  email: string
  first_name: string
  last_name: string
  password: string
  password2: string
}) {
  const { data } = await client.post('/auth/register/', payload)
  return data as User
}

export const getMe = () => client.get<User>('/auth/me/').then((r) => r.data)

// Manager: groomer management
export const getGroomers = () =>
  client.get<GroomerUser[]>('/auth/groomers/').then((r) => r.data)

export const createGroomer = (payload: {
  username: string
  email: string
  first_name: string
  last_name: string
  password: string
}) => client.post<GroomerUser>('/auth/groomers/', payload).then((r) => r.data)

export const toggleGroomerActive = (id: number, is_active: boolean) =>
  client.patch<GroomerUser>(`/auth/groomers/${id}/`, { is_active }).then((r) => r.data)

