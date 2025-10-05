'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  UploadCloud,
  LayoutDashboard,
  BarChart3,
  Lightbulb,
  Settings,
} from 'lucide-react';

import { cn } from '@/lib/utils';

const navItems = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/analytics', icon: BarChart3, label: 'Analytics' },
  { href: '/ai-insights', icon: Lightbulb, label: 'AI Insights' },
];

const settingsItem = { href: '/settings', icon: Settings, label: 'Settings' };

export function AppSidebar() {
  const pathname = usePathname();

  const renderNavItem = (item: typeof navItems[0] | typeof settingsItem) => {
    const isActive = pathname === item.href;
    return (
        <Link
          key={item.href}
          href={item.href}
          className={cn(
            'flex items-center gap-3 rounded-lg px-3 py-2 text-blue-100 transition-all hover:bg-sky-500/50 hover:text-white',
            { 'bg-sky-500 text-white': isActive }
          )}
        >
          <item.icon className="h-5 w-5" />
          <span className="">{item.label}</span>
        </Link>
    );
  }

  return (
      <aside className="fixed inset-y-0 left-0 z-10 hidden w-64 flex-col border-r bg-primary sm:flex">
        <nav className="flex flex-col gap-4 px-4 py-4">
          <Link
            href="/dashboard"
            className="group flex h-10 shrink-0 items-center justify-start gap-3 rounded-full text-lg font-semibold text-white md:h-10 md:text-base mb-4"
          >
            <div className='bg-background text-primary rounded-full p-2'>
              <UploadCloud className="h-5 w-5 transition-all group-hover:scale-110" />
            </div>
            <span className="font-bold text-xl">AquaHome</span>
          </Link>
          {navItems.map(item => renderNavItem(item))}
        </nav>
        <nav className="mt-auto flex flex-col items-center gap-4 px-4 py-4">
          {renderNavItem(settingsItem)}
        </nav>
      </aside>
  );
}
