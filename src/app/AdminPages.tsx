import AdminDashboard from '../features/admin/AdminDashboard'
import OperariosAdmin from '../features/admin/OperariosAdmin'
import TurnosAdmin from '../features/admin/TurnosAdmin'
import HistorialGlobal from '../features/admin/HistorialGlobal'
import OperacionesList from '../features/admin/OperacionesAdmin/OperacionesList'
import PrendasList from '../features/admin/PrendasAdmin/PrendasList'
import ColoresList from '../features/admin/ColoresAdmin/ColoresList'

export type AdminPageKey = 'taller' | 'turnos' | 'registros' | 'operaciones' | 'prendas' | 'colores' | 'operarios'

interface Props {
  page: AdminPageKey
}

export function AdminDashboardPage({ page }: Props) {
  switch (page) {
    case 'taller':
      return <AdminDashboard />
    case 'operarios':
      return <OperariosAdmin />
    case 'turnos':
      return <TurnosAdmin />
    case 'registros':
      return <HistorialGlobal />
    case 'operaciones':
      return <OperacionesList />
    case 'prendas':
      return <PrendasList />
    case 'colores':
      return <ColoresList />
    default:
      return <AdminDashboard />
  }
}

export default AdminDashboardPage
