'use client'

import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { useThemeToggle } from '@/lib/use-theme-toggle'
import { useSignOut } from './use-sign-out'
import { useAppStore } from '@/lib/store'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Bell, LogOut, User, Settings, Moon, Sun, Search } from 'lucide-react'

interface Props {
  staff: {
    name: string | null
    role: string
    email: string
    profile_photo_url: string | null
  }
}

export function Header({ staff }: Props) {
  const router = useRouter()
  const { unreadNotifications } = useAppStore()

  const handleSignOut = useSignOut()
  const toggleDarkMode = useThemeToggle()

  const initials = staff.name
    ? staff.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : 'U'

  const pathname = usePathname()
  const pathSegments = pathname.split('/').filter(Boolean)
  // Phones and iPads name the section instead of showing an id, "new" or "edit".
  const glassTitle = pathSegments.findLast(part => !/^[0-9a-f-]{36}$/i.test(part) && !['new', 'edit'].includes(part))?.replace(/-/g, ' ') || 'Dashboard'

  return (
    <header className="app-header fixed left-0 right-0 top-0 z-30 flex h-16 items-center justify-between border-b border-white/70 bg-[#e9ebf5]/85 px-4 backdrop-blur-xl transition-all duration-300 lg:left-[17.5rem] lg:px-7 dark:border-slate-800 dark:bg-slate-950/80">
      <div className="app-title ml-10 flex min-w-0 flex-1 items-center gap-3 lg:ml-0 glass:ml-0!">
        <Link href="/bookings?search=1" aria-label="Search bookings" className="hidden h-10 w-10 place-items-center rounded-full bg-white text-slate-600 shadow-sm sm:grid glass:hidden!">
          <Search className="h-4 w-4" />
        </Link>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold capitalize text-slate-950 dark:text-white">
            <span className="glass:hidden">{pathSegments[0] === 'bookings' && pathSegments.length === 2 && pathSegments[1] !== 'new' ? 'Booking details' : pathSegments.at(-1)?.replace(/-/g, ' ') || 'Dashboard'}</span><span className="hidden glass:inline">{glassTitle}</span>
          </p>
          <p className="hidden text-xs text-slate-500 sm:block">Fabb booking</p>
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex shrink-0 items-center gap-2">
        <Link href="/bookings?search=1" aria-label="Search bookings" className="glass-press hidden size-11 place-items-center rounded-full glass:grid"><Search className="size-[1.15rem]" /></Link>
        <Button variant="ghost" size="sm" aria-label="Switch between white and dark" onClick={toggleDarkMode} className="h-10 w-10 rounded-full bg-white text-slate-500 shadow-sm">
          <Sun className="hidden w-4 h-4 dark:block" /><Moon className="w-4 h-4 dark:hidden" />
        </Button>

        <Button
          variant="ghost"
          size="sm"
          aria-label="Notifications"
          className="relative h-10 w-10 rounded-full bg-white text-slate-500 shadow-sm"
          onClick={() => router.push('/notifications')}
        >
          <Bell className="w-4 h-4" />
          {unreadNotifications > 0 && (
            <Badge
              variant="destructive"
              className="absolute -top-1 -right-1 h-4 min-w-[16px] text-[10px] px-1 flex items-center justify-center"
            >
              {unreadNotifications}
            </Badge>
          )}
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" aria-label="Your account" className="h-11 gap-2 rounded-full bg-white px-2 pl-2 pr-3 shadow-sm">
              <Avatar className="w-7 h-7">
                <AvatarFallback className="text-xs bg-blue-100 text-blue-700">{initials}</AvatarFallback>
              </Avatar>
              <span className="hidden text-left lg:block">
                <span className="block text-sm font-semibold leading-tight text-slate-800 dark:text-slate-100">{staff.name || 'User'}</span>
                <span className="block text-[11px] capitalize leading-tight text-slate-400">{staff.role.replace(/_/g, ' ')}</span>
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <p className="font-medium">{staff.name}</p>
              <p className="text-xs text-slate-500 font-normal">{staff.email}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push('/settings/account')}>
              <User className="w-4 h-4 mr-2" />
              Profile
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push('/settings')}>
              <Settings className="w-4 h-4 mr-2" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleSignOut} className="text-red-600">
              <LogOut className="w-4 h-4 mr-2" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
