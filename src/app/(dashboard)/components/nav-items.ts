import {
  LayoutDashboard, CalendarCheck, Package, Users, CreditCard, BarChart3,
  FileChartColumn, UserCog, Wallet, Settings, Bell,
} from 'lucide-react'
import { hasPermission, ROUTE_PERMISSION_MAP } from '@/lib/permissions'

export interface NavItem {
  label: string
  href: string
  icon: React.ElementType
  badge?: number
  roles?: string[]
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Bookings', href: '/bookings', icon: CalendarCheck },
  { label: 'Inventory', href: '/inventory', icon: Package },
  { label: 'Customers', href: '/customers', icon: Users },
  { label: 'Payments', href: '/payments', icon: CreditCard },
  { label: 'Analytics', href: '/analytics', icon: BarChart3, roles: ['owner', 'manager', 'super_admin'] },
  { label: 'Reports', href: '/reports', icon: FileChartColumn, roles: ['owner', 'manager', 'super_admin'] },
  { label: 'Staff', href: '/staff', icon: UserCog, roles: ['owner', 'manager', 'super_admin'] },
  { label: 'Expenses', href: '/expenses', icon: Wallet, roles: ['owner', 'manager', 'super_admin'] },
]

export const BOTTOM_ITEMS: NavItem[] = [
  { label: 'Settings', href: '/settings', icon: Settings },
  { label: 'Notifications', href: '/notifications', icon: Bell },
]

export function canSeeNavItem(item: NavItem, role: string, permissions?: Record<string, boolean> | null): boolean {
  if (item.roles && !item.roles.includes(role)) return false
  const permission = ROUTE_PERMISSION_MAP[item.href]
  return permission ? hasPermission(role, permissions, permission) : true
}

export const isActivePath = (pathname: string, href: string) => pathname === href || pathname.startsWith(href + '/')
