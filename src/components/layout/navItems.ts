import {
  BarChart3,
  Building2,
  LayoutDashboard,
  TableProperties,
} from 'lucide-react';

export type AppTab = 'dashboard' | 'analytics' | 'bookkeeping' | 'central';

export const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  mobileLabel: string;
  icon: typeof LayoutDashboard;
}> = [
  {
    id: 'dashboard',
    label: 'Painel Geral',
    mobileLabel: 'Painel',
    icon: LayoutDashboard,
  },
  {
    id: 'analytics',
    label: 'Gráficos de Desempenho',
    mobileLabel: 'Gráficos',
    icon: BarChart3,
  },
  {
    id: 'bookkeeping',
    label: 'Escrituração Mensal',
    mobileLabel: 'Escrituração',
    icon: TableProperties,
  },
  {
    id: 'central',
    label: 'Central de Empresas',
    mobileLabel: 'Empresas',
    icon: Building2,
  },
];
