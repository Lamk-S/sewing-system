import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../shared/auth/useAuth';
import AdminLayout from '../shared/components/layout/AdminLayout';
import { AppSkeleton } from '../shared/components/ui/AppSkeleton';
import { LamkSewLogo } from '../shared/components/ui/LamkSewLogo';
import Login from '../pages/Login';
import NotFound from '../pages/NotFound';
import { AdminDashboard } from '../features/admin/AdminDashboard';
import { OperariosAdmin } from '../features/admin/OperariosAdmin';
import { TurnosAdmin } from '../features/admin/TurnosAdmin';
import { HistorialGlobal } from '../features/admin/HistorialGlobal';
import { OperacionesList } from '../features/admin/OperacionesAdmin/OperacionesList';
import { PrendasList } from '../features/admin/PrendasAdmin/PrendasList';
import { ColoresList } from '../features/admin/ColoresAdmin/ColoresList';
import RegistroTrabajador from '../features/production/RegistroTrabajador';
import TurnoManager from '../features/production/TurnoManager';
import ProduccionHistory from '../features/production/ProduccionHistory';
import RendimientoTrabajador from '../features/production/RendimientoTrabajador';

function PerfilNoDisponible() {
  const { retryProfile, signOut } = useAuth();
  return (
    <main className="min-h-screen bg-[#F6F4EE] text-[#0F172A] flex items-center justify-center px-6">
      <div className="w-full max-w-md bg-white rounded-xl border border-[#D6D1C2] p-7">
        <LamkSewLogo size="md" />
        <h1 className="mt-6 text-[24px] leading-tight font-semibold tracking-[-0.02em]">No pudimos cargar tu perfil</h1>
        <p role="alert" className="mt-2 text-[15px] leading-relaxed text-[#475569]">
          Revisa tu conexión a internet e inténtalo de nuevo. Si el problema sigue, habla con el administrador del taller.
        </p>
        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={retryProfile}
            className="h-12 px-5 rounded-lg bg-[#1E3A5F] hover:bg-[#2B4F7E] active:bg-[#0F2238] text-white text-[16px] font-semibold transition-colors motion-reduce:transition-none"
          >
            Reintentar
          </button>
          <button
            type="button"
            onClick={() => { void signOut(); }}
            className="h-12 px-5 rounded-lg border border-[#1E3A5F] bg-white hover:bg-[#F0F4F9] text-[#1E3A5F] text-[16px] font-semibold transition-colors motion-reduce:transition-none"
          >
            Cerrar sesión
          </button>
        </div>
      </div>
    </main>
  );
}

function ProtectedRoute() {
  const { session, loading, role, profileError } = useAuth();
  if (loading) return <AppSkeleton />;
  if (!session) return <Navigate to="/login" replace />;
  if (profileError || !role) return <PerfilNoDisponible />;
  return <Outlet />;
}
function RoleRedirect() {
  const { isAdmin } = useAuth();
  return <Navigate to={isAdmin ? '/admin/taller' : '/produccion'} replace />;
}
function AdminGuard() {
  const { isAdmin } = useAuth();
  return isAdmin ? <Outlet /> : <Navigate to="/produccion" replace />;
}
function TrabajadorGuard() {
  const { isTrabajador } = useAuth();
  return isTrabajador ? <Outlet /> : <Navigate to="/admin/taller" replace />;
}

export function RoutesApp() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<RoleRedirect />} />

        <Route element={<AdminGuard />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route path="taller" element={<AdminDashboard />} />
            <Route path="operarios" element={<OperariosAdmin />} />
            <Route path="turnos" element={<TurnosAdmin />} />
            <Route path="registros" element={<HistorialGlobal />} />
            <Route path="operaciones" element={<OperacionesList />} />
            <Route path="prendas" element={<PrendasList />} />
            <Route path="colores" element={<ColoresList />} />
            <Route index element={<Navigate to="taller" replace />} />
          </Route>
        </Route>

        <Route path="/produccion" element={<TrabajadorGuard />}>
          <Route index element={<RegistroTrabajador />} />
          <Route path="registro" element={<RegistroTrabajador />} />
          <Route path="turno" element={<TurnoManager />} />
          <Route path="turnos" element={<TurnoManager />} />
          <Route path="historial" element={<ProduccionHistory />} />
          <Route path="rendimiento" element={<RendimientoTrabajador />} />
        </Route>

        <Route path="/trabajador" element={<TrabajadorGuard />}>
          <Route index element={<Navigate to="/produccion" replace />} />
          <Route path="registro" element={<RegistroTrabajador />} />
          <Route path="turnos" element={<TurnoManager />} />
          <Route path="historial" element={<ProduccionHistory />} />
        </Route>

        <Route path="/app/*" element={<Navigate to="/" replace />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
export default RoutesApp;