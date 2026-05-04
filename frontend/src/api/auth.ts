import client from './client'
import { User } from '../types'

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
