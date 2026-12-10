import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../shared/auth/useAuth';
import Login from '../pages/Login';
import NotFound from '../pages/NotFound';
import RegistroTrabajador from '../features/production/RegistroTrabajador';
import TurnoManager from '../features/production/TurnoManager';
import ProduccionHistory from '../features/production/ProduccionHistory';
import Dashboard from '../pages/Dashboard';
import AdminDashboardPage from './AdminPages';
import { AdminLayout } from '../shared/components/layout/AdminLayout';

function Protected({ children, adminOnly = false }: { children: React.ReactNode; adminOnly?: boolean }) {
  const { session, isAdmin, isAuthLoading } = useAuth();
  if (isAuthLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-[#F6F4EE]">Cargando...</div>;
  }
  if (!session) {
    return <Navigate to="/login" replace />;
  }
  if (adminOnly && !isAdmin) {
    return <Navigate to="/produccion" replace />;
  }
  return <>{children}</>;
}

export default function RoutesApp() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/produccion" element={<Protected><RegistroTrabajador /></Protected>} />
      <Route path="/produccion/turno" element={<Protected><TurnoManager /></Protected>} />
      <Route path="/produccion/historial" element={<Protected><ProduccionHistory /></Protected>} />
      <Route path="/produccion/rendimiento" element={<Protected><Dashboard /></Protected>} />
      
      <Route path="/admin" element={<Protected adminOnly><AdminLayout><AdminDashboardPage page="taller" /></AdminLayout></Protected>} />
      <Route path="/admin/turnos" element={<Protected adminOnly><AdminLayout><AdminDashboardPage page="turnos" /></AdminLayout></Protected>} />
      <Route path="/admin/registros" element={<Protected adminOnly><AdminLayout><AdminDashboardPage page="registros" /></AdminLayout></Protected>} />
      <Route path="/admin/operaciones" element={<Protected adminOnly><AdminLayout><AdminDashboardPage page="operaciones" /></AdminLayout></Protected>} />
      <Route path="/admin/prendas" element={<Protected adminOnly><AdminLayout><AdminDashboardPage page="prendas" /></AdminLayout></Protected>} />
      <Route path="/admin/colores" element={<Protected adminOnly><AdminLayout><AdminDashboardPage page="colores" /></AdminLayout></Protected>} />
      <Route path="/admin/operarios" element={<Protected adminOnly><AdminLayout><AdminDashboardPage page="operarios" /></AdminLayout></Protected>} />

      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
