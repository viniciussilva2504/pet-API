import React from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import WorkSessionPage from './pages/WorkSessionPage'
import Settings from './pages/Settings'
import Matrix from './pages/Matrix'
import GroomerManagement from './pages/GroomerManagement'
import ServiceAnalytics from './pages/ServiceAnalytics'
import GroomingTime from './pages/GroomingTime'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 1000 * 30, retry: 1 },
  },
})

function Wrap({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <Layout>{children}</Layout>
    </ProtectedRoute>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Wrap><Dashboard /></Wrap>} />
          <Route path="/session/:id" element={<Wrap><WorkSessionPage /></Wrap>} />
          <Route path="/settings" element={<Wrap><Settings /></Wrap>} />
          <Route path="/groomingtime" element={<Wrap><GroomingTime /></Wrap>} />
          <Route path="/matrix" element={<Wrap><Matrix /></Wrap>} />
          <Route path="/groomers" element={<Wrap><GroomerManagement /></Wrap>} />
          <Route path="/analytics" element={<Wrap><ServiceAnalytics /></Wrap>} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

