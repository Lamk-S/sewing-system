import AdminDashboard from './AdminDashboard'
import OperariosAdmin from './OperariosAdmin'
import TurnosAdmin from './TurnosAdmin'
import HistorialGlobal from './HistorialGlobal'
import OperacionesList from './OperacionesAdmin/OperacionesList'
import PrendasList from './PrendasAdmin/PrendasList'
import ColoresList from './ColoresAdmin/ColoresList'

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
