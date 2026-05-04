import client from './client'
import type { Breed } from '../types'

export const getBreeds = (type: 'dog' | 'cat', q?: string) =>
  client.get<Breed[]>('/breeds/', { params: { type, q } }).then((r) => r.data)
