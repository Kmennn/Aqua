import type { ReactNode } from 'react';
import { AppSidebar } from '@/components/app/sidebar';
import { AppHeader } from '@/components/app/header';
import { waterDataService } from '@/lib/data';

export default function AppLayout({ children }: { children: ReactNode }) {
  const user = waterDataService.getUserProfile();

  return (
    <div className="flex min-h-screen w-full bg-muted/40">
      <AppSidebar />
      <div className="flex flex-col sm:gap-4 sm:py-4 sm:pl-14 w-full">
        <AppHeader user={user} />
        <main className="flex-1 p-4 sm:px-6 sm:py-0 gap-4">
          {children}
        </main>
      </div>
    </div>
  );
}
