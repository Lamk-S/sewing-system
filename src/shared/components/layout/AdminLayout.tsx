import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth';
import { LamkSewLogo } from '../ui/LamkSewLogo';
import { useState } from 'react';

const navItems = [
  { group: 'SUPERVISIÓN' },
  { to: '/admin/taller', label: 'Taller', icon: '⌂' },
  { to: '/admin/operarios', label: 'Operarios', icon: '◐' },
  { to: '/admin/turnos', label: 'Turnos', icon: '◷' },
  { to: '/admin/registros', label: 'Registros', icon: '≡' },
  { group: 'CATÁLOGOS' },
  { to: '/admin/operaciones', label: 'Operaciones', icon: '≋' },
  { to: '/admin/prendas', label: 'Prendas', icon: '☰' },
  { to: '/admin/colores', label: 'Colores', icon: '◍' },
];

export function AdminLayout() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex">
      <aside className="hidden lg:flex w-65 shrink-0 bg-white border-r border-slate-200 flex-col sticky top-0 h-screen">
        <div className="h-16 flex items-center px-5 border-b border-slate-100"><LamkSewLogo /></div>
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {navItems.map((item, idx) => {
            if ('group' in item) { return (<div key={`g-${idx}`} className="px-3 pt-2"><span className="text-[11px] tracking-widest font-semibold text-slate-400">{item.group}</span></div>); }
            return (<NavLink key={item.to} to={item.to} className={({ isActive }) => `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition ${isActive ? 'bg-blue-900/10 text-blue-900 font-medium' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}><span className="w-5 text-center">{item.icon}</span>{item.label}</NavLink>);
          })}
        </nav>
        <div className="border-t border-slate-100 p-4 bg-white mt-auto">
          <div className="flex items-center gap-3 mb-3">
            <div className="h-9 w-9 rounded-full bg-blue-900 text-white flex items-center justify-center text-sm font-semibold">{(profile?.nombres?.[0] ?? 'A').toUpperCase()}</div>
            <div className="min-w-0"><p className="text-sm font-medium truncate">{profile ? `${profile.nombres} ${profile.apellidos}`.trim() : 'Administrador'}</p><p className="text-xs text-slate-500">Administrador</p></div>
          </div>
          <button onClick={handleLogout} className="w-full text-left text-sm text-slate-600 hover:text-slate-900 py-2 px-3 rounded-lg hover:bg-slate-50 transition border border-slate-200">Cerrar sesión</button>
        </div>
      </aside>
      <div className="lg:hidden fixed top-0 inset-x-0 h-14 bg-white border-b border-slate-200 z-40 flex items-center justify-between px-4"><LamkSewLogo /><button onClick={() => setMobileOpen((v) => !v)} className="p-2 rounded-lg border border-slate-200">☰</button></div>
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/30" onClick={() => setMobileOpen(false)}>
          <aside className="w-70 h-full bg-white flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="h-14 flex items-center px-5 border-b"><LamkSewLogo /></div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">{navItems.map((item, idx) => { if ('group' in item) { return (<div key={`g-${idx}`} className="px-3 pt-2"><span className="text-[11px] tracking-widest font-semibold text-slate-400">{item.group}</span></div>); } return (<NavLink key={item.to} to={item.to} onClick={() => setMobileOpen(false)} className={({ isActive }) => `flex items-center gap-3 px-3 py-2 rounded-lg text-sm ${isActive ? 'bg-blue-900/10 text-blue-900 font-medium' : 'text-slate-600'}`}><span className="w-5 text-center">{item.icon}</span>{item.label}</NavLink>); })}</nav>
            <div className="border-t p-4 bg-white mt-auto"><button onClick={handleLogout} className="w-full text-left text-sm border rounded-lg py-2 px-3">Cerrar sesión</button></div>
          </aside>
        </div>
      )}
      <main className="flex-1 min-w-0"><div className="lg:hidden h-14" /><div className="min-h-screen"><Outlet /></div></main>
    </div>
  );
}
export default AdminLayout;
