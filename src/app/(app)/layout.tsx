import type { ReactNode } from 'react';
import { AppSidebar } from '@/components/app/sidebar';
import { AppHeader } from '@/components/app/header';
import { waterDataService } from '@/lib/data';

export default function AppLayout({ children }: { children: ReactNode }) {
  const user = waterDataService.getUserProfile();

  return (
    <div className="flex min-h-screen w-full bg-background">
      <AppSidebar />
      <div className="flex flex-col w-full sm:pl-20">
        <AppHeader user={user} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}