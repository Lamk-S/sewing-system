import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from '../shared/auth/AuthProvider'
import AppLayout from '../shared/components/layout/AppLayout'
import Login from '../pages/Login'
import AdminDashboard from '../features/admin/AdminDashboard'
import Dashboard from '../pages/Dashboard'
import RegistroTrabajador from '../features/production/RegistroTrabajador'
import TurnoManager from '../features/production/TurnoManager'
import ProduccionHistory from '../features/production/ProduccionHistory'
import NotFound from '../pages/NotFound'

function AuthLoadingFallback() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] animate-pulse">
      <div className="h-14 border-b border-slate-200 bg-white" />
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-4">
        <div className="h-24 rounded-xl bg-white border border-slate-200" />
        <div className="h-64 rounded-xl bg-white border border-slate-200" />
      </div>
    </div>
  )
}

const PublicRoute = ({ children }: { children: React.ReactNode }) => {
  const { session, isAdmin, isAuthLoading } = useAuth()
  if (isAuthLoading) return <AuthLoadingFallback />
  if (session) return <Navigate to={isAdmin ? '/admin' : '/produccion'} replace />
  return <>{children}</>
}

const RequireAdmin = ({ children }: { children: React.ReactNode }) => {
  const { session, isAdmin, isAuthLoading } = useAuth()
  if (isAuthLoading) return <AuthLoadingFallback />
  if (!session) return <Navigate to="/" replace />
  if (!isAdmin) return <Navigate to="/produccion" replace />
  return <>{children}</>
}

const RequireWorker = ({ children }: { children: React.ReactNode }) => {
  const { session, isAdmin, isAuthLoading } = useAuth()
  if (isAuthLoading) return <AuthLoadingFallback />
  if (!session) return <Navigate to="/" replace />
  if (isAdmin) return <Navigate to="/admin" replace />
  return <>{children}</>
}

const RequireAuth = ({ children }: { children: React.ReactNode }) => {
  const { session, isAuthLoading } = useAuth()
  if (isAuthLoading) return <AuthLoadingFallback />
  if (!session) return <Navigate to="/" replace />
  return <>{children}</>
}

export default function RoutesApp() {
  return (
    <Routes>
      <Route path="/" element={<PublicRoute><Login /></PublicRoute>} />
      <Route element={<AppLayout />}>
        <Route path="/admin" element={<RequireAdmin><AdminDashboard /></RequireAdmin>} />
        <Route path="/produccion" element={<RequireWorker><RegistroTrabajador /></RequireWorker>} />
        <Route path="/dashboard" element={<RequireWorker><Dashboard /></RequireWorker>} />
        <Route path="/historial" element={<RequireWorker><ProduccionHistory /></RequireWorker>} />
        <Route path="/turnos" element={<RequireAuth><TurnoManager /></RequireAuth>} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
