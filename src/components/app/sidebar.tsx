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

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

const navItems = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/analytics', icon: BarChart3, label: 'Analytics' },
  { href: '/ai-insights', icon: Lightbulb, label: 'AI Insights' },
];

const settingsItem = { href: '/settings', icon: Settings, label: 'Settings' };

export function AppSidebar() {
  const pathname = usePathname();

  const renderNavItem = (item: typeof navItems[0] | typeof settingsItem, isSettings = false) => {
    const isActive = pathname === item.href;
    return (
      <Tooltip key={item.href}>
        <TooltipTrigger asChild>
          <Link
            href={item.href}
            className={cn(
              'flex h-10 w-10 items-center justify-center rounded-lg text-blue-100 transition-colors hover:bg-sky-500/50 hover:text-white',
              { 'bg-sky-500 text-white': isActive },
              isSettings ? 'mt-auto' : ''
            )}
            aria-current={isActive ? 'page' : undefined}
          >
            <item.icon className="h-5 w-5" />
            <span className="sr-only">{item.label}</span>
          </Link>
        </TooltipTrigger>
        <TooltipContent side="right">{item.label}</TooltipContent>
      </Tooltip>
    );
  }

  return (
    <TooltipProvider>
      <aside className="fixed inset-y-0 left-0 z-10 hidden w-20 flex-col border-r bg-primary sm:flex">
        <nav className="flex flex-col items-center gap-4 px-2 py-4">
          <Link
            href="/dashboard"
            className="group flex h-10 w-10 shrink-0 items-center justify-center gap-2 rounded-full bg-background text-lg font-semibold text-primary md:h-10 md:w-10 md:text-base mb-4"
          >
            <UploadCloud className="h-5 w-5 transition-all group-hover:scale-110" />
            <span className="sr-only">AquaHome</span>
          </Link>
          {navItems.map(item => renderNavItem(item))}
        </nav>
        <nav className="mt-auto flex flex-col items-center gap-4 px-2 py-4">
          {renderNavItem(settingsItem, true)}
        </nav>
      </aside>
    </TooltipProvider>
  );
}