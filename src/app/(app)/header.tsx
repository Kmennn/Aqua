'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  LayoutDashboard,
  Lightbulb,
  Menu,
  Settings,
  UploadCloud,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { waterDataService } from '@/lib/data';
import { useEffect, useState } from 'react';
import type { UserProfile } from '@/lib/types';

const navItems = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/analytics', icon: BarChart3, label: 'Analytics' },
  { href: '/ai-insights', icon: Lightbulb, label: 'AI Insights' },
];

const settingsItem = { href: '/settings', icon: Settings, label: 'Settings' };

export function AppHeader() {
  const pathname = usePathname();
  const currentPath =
    navItems.find(item => item.href === pathname)?.label ||
    (pathname === settingsItem.href ? settingsItem.label : 'Dashboard');

  const [user, setUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    // Set initial user profile
    setUser(waterDataService.getUserProfile());

    // Listen for updates
    const handleProfileUpdate = (updatedProfile: UserProfile) => {
      setUser(updatedProfile);
    };

    waterDataService.on('userProfileUpdated', handleProfileUpdate);

    // Clean up listener on component unmount
    return () => {
      waterDataService.off('userProfileUpdated', handleProfileUpdate);
    };
  }, []);

  if (!user) {
    return (
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        {/* You can render a loading state or a slimmed-down header here */}
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
      <div className="flex items-center gap-4">
        <Sheet>
          <SheetTrigger asChild>
            <Button size="icon" variant="outline" className="sm:hidden">
              <Menu className="h-5 w-5" />
              <span className="sr-only">Toggle Menu</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="sm:max-w-xs bg-primary text-primary-foreground">
            <nav className="grid gap-6 text-lg font-medium">
              <Link
                href="/dashboard"
                className="group flex h-10 shrink-0 items-center justify-start gap-3 rounded-full text-lg font-semibold text-white md:h-10 md:text-base mb-4"
              >
                <div className='bg-background text-primary rounded-full p-2'>
                  <UploadCloud className="h-5 w-5 transition-all group-hover:scale-110" />
                </div>
                <span className="font-bold text-xl">AquaHome</span>
              </Link>
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-4 px-2.5 rounded-md ${
                    pathname === item.href
                      ? 'bg-sky-500 text-white'
                      : 'text-blue-100 hover:text-white hover:bg-sky-500/50'
                  }`}
                >
                  <item.icon className="h-5 w-5" />
                  {item.label}
                </Link>
              ))}
               <Link
                  href={settingsItem.href}
                  className={`flex items-center gap-4 px-2.5 rounded-md ${
                    pathname === settingsItem.href
                      ? 'bg-sky-500 text-white'
                      : 'text-blue-100 hover:text-white hover:bg-sky-500/50'
                  }`}
                >
                  <settingsItem.icon className="h-5 w-5" />
                  {settingsItem.label}
                </Link>
            </nav>
          </SheetContent>
        </Sheet>
        <h1 className="text-2xl font-semibold hidden md:block">{currentPath}</h1>
      </div>
      
      <div className="flex items-center gap-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="flex items-center gap-3"
            >
              <div className="text-right hidden sm:block">
                  <div className="font-semibold">{user.name}</div>
                  <div className="text-sm text-muted-foreground">{user.email}</div>
              </div>
              <Image
                src={user.avatarUrl}
                width={40}
                height={40}
                alt="Avatar"
                className="overflow-hidden rounded-full"
                data-ai-hint="person portrait"
              />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="sm:hidden">
              <div>{user.name}</div>
              <div className="font-normal text-sm text-muted-foreground">{user.email}</div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="sm:hidden"/>
            <DropdownMenuItem asChild><Link href="/settings">Settings</Link></DropdownMenuItem>
            <DropdownMenuItem>Support</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild><Link href="/login">Logout</Link></DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
