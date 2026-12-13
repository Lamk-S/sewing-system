import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../shared/auth/useAuth';
import AdminLayout from '../shared/components/layout/AdminLayout';
import AppLayout from '../shared/components/layout/AppLayout';
import { AppSkeleton } from '../shared/components/ui/AppSkeleton';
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

function ProtectedRoute() {
  const { session, loading } = useAuth();
  if (loading) return <AppSkeleton />;
  if (!session) return <Navigate to="/login" replace />;
  return <Outlet />;
}
function RoleRedirect() {
  const { role, loading, isAdmin } = useAuth();
  if (loading) return <AppSkeleton />;
  if (!role) return <AppSkeleton />;
  if (isAdmin) return <Navigate to="/admin/taller" replace />;
  return <Navigate to="/produccion" replace />;
}
function AdminGuard() {
  const { isAdmin, loading, role } = useAuth();
  if (loading) return <AppSkeleton />;
  if (!role) return <AppSkeleton />;
  if (!isAdmin) return <Navigate to="/produccion" replace />;
  return <Outlet />;
}
function TrabajadorGuard() {
  const { isTrabajador, loading, role } = useAuth();
  if (loading) return <AppSkeleton />;
  if (!role) return <AppSkeleton />;
  if (!isTrabajador) return <Navigate to="/admin/taller" replace />;
  return <Outlet />;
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
          <Route path="rendimiento" element={<ProduccionHistory />} />
        </Route>

        <Route path="/trabajador" element={<TrabajadorGuard />}>
          <Route index element={<Navigate to="/produccion" replace />} />
          <Route path="registro" element={<RegistroTrabajador />} />
          <Route path="turnos" element={<TurnoManager />} />
          <Route path="historial" element={<ProduccionHistory />} />
        </Route>

        <Route path="/app" element={<AppLayout />}>
          <Route index element={<RoleRedirect />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
export default RoutesApp;
