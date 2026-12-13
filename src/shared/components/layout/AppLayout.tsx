import { useAuth } from '../../auth/useAuth';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
export function AppLayout() {
  const { profile, isAdmin, loading: isAuthLoading } = useAuth();
  const navigate = useNavigate();
  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };
  if (isAuthLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-[#F6F4EE] text-[14px] text-[#5A6478]">Cargando...</div>;
  }
  return (
    <div className="min-h-screen bg-[#F6F4EE] flex flex-col">
      <header className="h-14 px-5 flex items-center justify-between border-b border-[#D6D1C2] bg-white">
        <div className="flex items-center gap-6">
          <span className="font-bold text-[16px] tracking-tight">LamkSew</span>
          <nav className="flex items-center gap-1">
            {isAdmin ? (
              <>
                <NavLink to="/admin" className={({ isActive }) => `px-3 py-1.5 rounded-lg text-[13px] font-medium ${isActive ? 'bg-[#1E3A5F] text-white' : 'text-[#475569] hover:bg-[#F8FAFC]'}`}>Taller</NavLink>
                <NavLink to="/admin/turnos" className={({ isActive }) => `px-3 py-1.5 rounded-lg text-[13px] font-medium ${isActive ? 'bg-[#1E3A5F] text-white' : 'text-[#475569] hover:bg-[#F8FAFC]'}`}>Turnos</NavLink>
                <NavLink to="/admin/registros" className={({ isActive }) => `px-3 py-1.5 rounded-lg text-[13px] font-medium ${isActive ? 'bg-[#1E3A5F] text-white' : 'text-[#475569] hover:bg-[#F8FAFC]'}`}>Registros</NavLink>
              </>
            ) : (
              <>
                <NavLink to="/produccion" className={({ isActive }) => `px-3 py-1.5 rounded-lg text-[13px] font-medium ${isActive ? 'bg-[#1E3A5F] text-white' : 'text-[#475569] hover:bg-[#F8FAFC]'}`}>Registrar</NavLink>
                <NavLink to="/produccion/turno" className={({ isActive }) => `px-3 py-1.5 rounded-lg text-[13px] font-medium ${isActive ? 'bg-[#1E3A5F] text-white' : 'text-[#475569] hover:bg-[#F8FAFC]'}`}>Turno</NavLink>
                <NavLink to="/produccion/historial" className={({ isActive }) => `px-3 py-1.5 rounded-lg text-[13px] font-medium ${isActive ? 'bg-[#1E3A5F] text-white' : 'text-[#475569] hover:bg-[#F8FAFC]'}`}>Historial</NavLink>
                <NavLink to="/produccion/rendimiento" className={({ isActive }) => `px-3 py-1.5 rounded-lg text-[13px] font-medium ${isActive ? 'bg-[#1E3A5F] text-white' : 'text-[#475569] hover:bg-[#F8FAFC]'}`}>Rendimiento</NavLink>
              </>
            )}
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[13px] text-[#475569]">{profile ? `${profile.nombres} ${profile.apellidos}` : ''} · {profile?.rol ?? ''}</span>
          <button onClick={() => { void handleLogout(); }} className="h-8 px-3 rounded-lg border border-[#E2E8F0] bg-white text-[13px] font-medium hover:bg-[#F8FAFC]">Salir</button>
        </div>
      </header>
      <main className="flex-1 p-4 md:p-6">
        <Outlet />
      </main>
    </div>
  );
}

export default AppLayout;
