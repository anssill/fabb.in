'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { LogOut, MoonStar, MoreHorizontal, Plus, Sun, UserRound } from 'lucide-react'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { useAppStore } from '@/lib/store'
import { useThemeToggle } from '@/lib/use-theme-toggle'
import { BranchSwitcher } from './BranchSwitcher'
import { useSignOut } from './use-sign-out'
import { BOTTOM_ITEMS, NAV_ITEMS, canSeeNavItem, isActivePath, type NavItem } from './nav-items'

interface Props {
  staff: { name: string | null; role: string; branch_id: string | null; permissions?: Record<string, boolean> | null }
  branches: { id: string; name?: string | null }[]
}

/** Navigation for phones (floating bar) and iPads (rail). Desktop keeps the sidebar. */
export function GlassNav({ staff, branches }: Props) {
  const current = usePathname()
  // The bar follows the finger at once; the page dims until the next one is ready.
  const [target, setTarget] = useState<{ from: string; to: string } | null>(null)
  const going = target && target.from === current && target.to !== current
  const pathname = going ? target.to : current
  const go = (to: string) => () => setTarget({ from: current, to })
  useEffect(() => {
    if (!going) return
    const shell = document.querySelector('.app-content')
    shell?.classList.add('app-pending')
    const giveUp = setTimeout(() => setTarget(null), 10_000)
    return () => { clearTimeout(giveUp); shell?.classList.remove('app-pending') }
  }, [going])
  const [moreOpen, setMoreOpen] = useState(false)
  const toggleTheme = useThemeToggle()
  const signOut = useSignOut()
  const unread = useAppStore(state => state.unreadNotifications)

  const visible = NAV_ITEMS.filter(item => canSeeNavItem(item, staff.role, staff.permissions))
  const all = [...visible, ...BOTTOM_ITEMS.filter(item => canSeeNavItem(item, staff.role, staff.permissions))]
  const canBook = visible.some(item => item.href === '/bookings')
  const dock = visible.slice(0, 3)
  const rail = visible.slice(0, 5)
  const onNew = pathname === '/bookings/new'
  const label = (item: NavItem) => item.href === '/dashboard' ? 'Home' : item.label
  const initials = (staff.name || 'U').split(' ').map(part => part[0]).join('').toUpperCase().slice(0, 2)

  // Phone bar: two pages, the round "new booking" button, one page, then More.
  const left = dock.slice(0, 2), right = dock.slice(2)
  const slots = [...left, ...(canBook ? ['new' as const] : []), ...right, 'more' as const]
  const activeSlot = slots.findIndex(slot => typeof slot === 'object' && !onNew && isActivePath(pathname, slot.href))
  const more = <><MoreHorizontal className="size-[1.35rem]" />More{unread > 0 && <span className="absolute right-[calc(50%-1.1rem)] top-2 size-2 rounded-full bg-red-500" />}</>

  return <>
    <nav aria-label="Main" className="glass-dock glass-float fixed inset-x-4 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 mx-auto hidden max-w-md rounded-full p-1.5 glass:block pad:hidden">
      <div className="relative grid" style={{ gridTemplateColumns: `repeat(${slots.length}, minmax(0, 1fr))` }}>
        <span aria-hidden className="glass-tile absolute inset-y-0 left-0 rounded-full! transition-[translate,opacity] duration-500 ease-[var(--glass-spring)]"
          style={{ width: `${100 / slots.length}%`, translate: `${Math.max(activeSlot, 0) * 100}% 0`, opacity: activeSlot < 0 ? 0 : 1 }} />
        {slots.map(slot => slot === 'new'
          ? <Link key="new" onClick={go('/bookings/new')} href="/bookings/new" aria-label="New booking" className="glass-press relative m-auto grid size-13 place-items-center rounded-full bg-[#4f46e5] text-white"><Plus className="size-6" /></Link>
          : slot === 'more'
            ? <button key="more" type="button" onClick={() => setMoreOpen(true)} className="glass-press relative flex h-14 flex-col items-center justify-center gap-0.5 text-[0.6875rem] font-medium text-muted-foreground">{more}</button>
            : <Link key={slot.href} onClick={go(slot.href)} href={slot.href} aria-current={slots[activeSlot] === slot ? 'page' : undefined}
                className={`glass-press relative flex h-14 flex-col items-center justify-center gap-0.5 text-[0.6875rem] font-medium ${slots[activeSlot] === slot ? 'text-[#1d55da] dark:text-[#8fb0ff]' : 'text-muted-foreground'}`}>
                <slot.icon className="size-[1.35rem]" />{label(slot)}
              </Link>)}
      </div>
    </nav>

    <nav aria-label="Main" className="glass-float fixed bottom-4 left-4 top-[calc(1rem+env(safe-area-inset-top))] z-40 hidden w-[5.25rem] flex-col items-center gap-1 overflow-y-auto rounded-[2rem] p-2 glass-scroll pad:flex">
      <Link href="/settings/account" aria-label="Your profile" className="glass-press mb-2 grid size-12 shrink-0 place-items-center rounded-full bg-[#f1e4d6] text-base font-semibold text-[#7a3a1a]">{initials}</Link>
      {rail.map(item => {
        const active = !onNew && isActivePath(pathname, item.href)
        return <Link key={item.href} onClick={go(item.href)} href={item.href} aria-current={active ? 'page' : undefined}
          className={`glass-press flex h-15 w-full shrink-0 flex-col items-center justify-center gap-1 rounded-[1.3rem] text-[0.6875rem] font-medium ${active ? 'bg-[#4f46e5] text-white' : 'text-muted-foreground'}`}>
          <item.icon className="size-[1.35rem]" />{label(item)}
        </Link>
      })}
      <button type="button" onClick={() => setMoreOpen(true)} className="glass-press relative flex h-15 w-full shrink-0 flex-col items-center justify-center gap-1 rounded-[1.3rem] text-[0.6875rem] font-medium text-muted-foreground">{more}</button>
      {canBook && <Link onClick={go('/bookings/new')} href="/bookings/new" aria-label="New booking" className="glass-press mt-auto grid size-14 shrink-0 place-items-center rounded-full bg-[#4f46e5] text-white"><Plus className="size-6" /></Link>}
    </nav>

    <Drawer open={moreOpen} onOpenChange={setMoreOpen}>
      <DrawerContent className="mx-auto w-full max-w-xl">
        <DrawerHeader><DrawerTitle className="text-lg">{staff.name || 'Menu'}</DrawerTitle><DrawerDescription className="capitalize">{staff.role.replace(/_/g, ' ')}</DrawerDescription></DrawerHeader>
        <div className="space-y-4 overflow-y-auto px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
          <BranchSwitcher branches={branches} currentBranchId={staff.branch_id || ''} />
          <div className="grid grid-cols-3 gap-2 pad:grid-cols-4">
            {all.map(item => <Link key={item.href} href={item.href} onClick={() => { setMoreOpen(false); go(item.href)() }} className="glass-tile glass-press relative flex min-h-20 flex-col items-center justify-center gap-1.5 p-2 text-center text-xs font-medium">
              <item.icon className="size-5 text-[#2463f5] dark:text-[#8fb0ff]" />{label(item)}
              {item.href === '/notifications' && unread > 0 && <span className="absolute right-2 top-2 rounded-full bg-red-600 px-1.5 text-[0.6875rem] text-white">{unread}</span>}
            </Link>)}
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button type="button" onClick={toggleTheme} className="glass-tile glass-press flex min-h-12 items-center justify-center gap-2 px-2 text-sm font-medium"><Sun className="hidden size-4 dark:block" /><MoonStar className="size-4 dark:hidden" /><span className="hidden dark:inline">White</span><span className="dark:hidden">Dark</span></button>
            <Link href="/settings/account" onClick={() => setMoreOpen(false)} className="glass-tile glass-press flex min-h-12 items-center justify-center gap-2 px-2 text-sm font-medium"><UserRound className="size-4" />Profile</Link>
            <button type="button" onClick={signOut} className="glass-tile glass-press flex min-h-12 items-center justify-center gap-2 px-2 text-sm font-medium text-destructive"><LogOut className="size-4" />Sign out</button>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  </>
}
