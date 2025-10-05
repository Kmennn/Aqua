'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Droplet,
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
              'flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-foreground md:h-8 md:w-8',
              { 'bg-accent text-accent-foreground': isActive },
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
      <aside className="fixed inset-y-0 left-0 z-10 hidden w-14 flex-col border-r bg-background sm:flex">
        <nav className="flex flex-col items-center gap-4 px-2 sm:py-5">
          <Link
            href="/dashboard"
            className="group flex h-9 w-9 shrink-0 items-center justify-center gap-2 rounded-full bg-primary text-lg font-semibold text-primary-foreground md:h-8 md:w-8 md:text-base"
          >
            <Droplet className="h-5 w-5 transition-all group-hover:scale-110" />
            <span className="sr-only">AquaHome</span>
          </Link>
          {navItems.map(item => renderNavItem(item))}
        </nav>
        <nav className="mt-auto flex flex-col items-center gap-4 px-2 sm:py-5">
          {renderNavItem(settingsItem, true)}
        </nav>
      </aside>
    </TooltipProvider>
  );
}
