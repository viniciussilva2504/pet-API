import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { login, register as registerUser, getMe } from '../api/auth'
import { useAuthStore } from '../store/authStore'

type Mode = 'login' | 'register'

interface LoginForm {
  username: string
  password: string
}

interface RegisterForm {
  username: string
  email: string
  first_name: string
  last_name: string
  password: string
  password2: string
}

export default function Login() {
  const [mode, setMode] = useState<Mode>('login')
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const setTokens = useAuthStore((s) => s.setTokens)
  const setStaff = useAuthStore((s) => s.setStaff)

  const loginForm = useForm<LoginForm>()
  const registerForm = useForm<RegisterForm>()

  async function handleLogin(data: LoginForm) {
    setError('')
    try {
      const tokens = await login(data.username, data.password)
      setTokens(tokens.access, tokens.refresh)
      // Fetch profile to get is_staff
      try {
        const me = await getMe()
        setStaff(me.is_staff)
      } catch { /* ignore */ }
      navigate('/')
    } catch {
      setError('Credenciais inválidas. Tente novamente.')
    }
  }

  async function handleRegister(data: RegisterForm) {
    setError('')
    try {
      await registerUser(data)
      const tokens = await login(data.username, data.password)
      setTokens(tokens.access, tokens.refresh)
      navigate('/')
    } catch (err: unknown) {
      const e = err as { response?: { data?: Record<string, string[]> } }
      const msgs = Object.values(e?.response?.data ?? {}).flat()
      setError(msgs[0] ?? 'Erro ao criar conta.')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ backgroundColor: '#ffffff' }}>
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div
            className="inline-flex items-center justify-center w-16 h-16 mb-4"
            style={{ backgroundColor: '#111111', borderRadius: '2px' }}
          >
            <span className="text-white font-black text-2xl tracking-tighter">PG</span>
          </div>
          <h1 className="text-3xl font-black tracking-tight text-ink-900">
            PetGroom <span style={{ color: '#1B4FFF' }}>Log</span>
          </h1>
          <p className="text-ink-500 mt-1 text-sm">Registo de serviços de grooming</p>
        </div>

        <div className="card p-8">
          {/* Tabs */}
          <div className="flex overflow-hidden border border-ink-100 mb-6" style={{ borderRadius: '2px' }}>
            {(['login', 'register'] as Mode[]).map((m) => (
              <button
                key={m}
                onClick={() => { setMode(m); setError('') }}
                className={`flex-1 py-2 text-sm font-bold tracking-wide transition-colors ${
                  mode === m ? 'bg-ink-900 text-white' : 'bg-white text-ink-500 hover:bg-surface'
                }`}
              >
                {m === 'login' ? 'Entrar' : 'Criar Conta'}
              </button>
            ))}
          </div>

          {error && (
            <div className="mb-4 px-4 py-3 border border-bred text-sm text-bred" style={{ borderRadius: '2px' }}>
              {error}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={loginForm.handleSubmit(handleLogin)} className="space-y-4">
              <div>
                <label className="label">Utilizador</label>
                <input className="input" {...loginForm.register('username', { required: true, maxLength: 50 })} />
              </div>
              <div>
                <label className="label">Senha</label>
                <input
                  type="password"
                  className="input"
                  {...loginForm.register('password', { required: true, maxLength: 50 })}
                />
              </div>
              <button type="submit" className="btn-primary w-full justify-center">
                Entrar
              </button>
            </form>
          ) : (
            <form onSubmit={registerForm.handleSubmit(handleRegister)} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Nome</label>
                  <input className="input" {...registerForm.register('first_name', { maxLength: 50 })} />
                </div>
                <div>
                  <label className="label">Apelido</label>
                  <input className="input" {...registerForm.register('last_name', { maxLength: 50 })} />
                </div>
              </div>
              <div>
                <label className="label">Utilizador *</label>
                <input className="input" {...registerForm.register('username', { required: true, maxLength: 50 })} />
              </div>
              <div>
                <label className="label">Email</label>
                <input type="email" className="input" {...registerForm.register('email', { maxLength: 100 })} />
              </div>
              <div>
                <label className="label">Senha *</label>
                <input
                  type="password"
                  className="input"
                  {...registerForm.register('password', { required: true, maxLength: 50 })}
                />
              </div>
              <div>
                <label className="label">Confirmar Senha *</label>
                <input
                  type="password"
                  className="input"
                  {...registerForm.register('password2', { required: true, maxLength: 50 })}
                />
              </div>
              <button type="submit" className="btn-primary w-full justify-center">
                Criar Conta
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
