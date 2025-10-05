
'use client';

import { useState, useEffect } from 'react';
import { Droplet } from 'lucide-react';
import { LoginForm } from '@/components/login-form';

export default function LoginPage() {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-background">
      <div className="animated-gradient absolute inset-0 z-0" />
      {isClient && (
        <div className="bubbles">
          {[...Array(7)].map((_, i) => (
            <div key={i} className="bubble" />
          ))}
        </div>
      )}
      <div className="relative z-10 flex flex-col items-center text-center text-white mb-8">
        <Droplet className="h-16 w-16 mb-4" />
        <h1 className="text-5xl font-bold tracking-tight font-headline">
          Welcome to AquaHome
        </h1>
        <p className="mt-2 text-lg text-white/80">
          Your smart water monitoring solution.
        </p>
      </div>
      <LoginForm />
    </div>
  );
}
