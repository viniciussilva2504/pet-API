import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface AuthState {
  accessToken: string | null
  refreshToken: string | null
  isStaff: boolean
  setTokens: (access: string, refresh: string, isStaff?: boolean) => void
  setStaff: (isStaff: boolean) => void
  logout: () => void
  isAuthenticated: () => boolean
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      refreshToken: null,
      isStaff: false,
      setTokens: (access, refresh, isStaff = false) =>
        set({ accessToken: access, refreshToken: refresh, isStaff }),
      setStaff: (isStaff) => set({ isStaff }),
      logout: () => set({ accessToken: null, refreshToken: null, isStaff: false }),
      isAuthenticated: () => !!get().accessToken,
    }),
    { name: 'petgroomlog-auth' }
  )
)
