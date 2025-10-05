'use client';

import { useState, useEffect } from 'react';
import { waterDataService } from '@/lib/data';

export default function RealTimeFlow() {
  const [flow, setFlow] = useState(0);

  useEffect(() => {
    // Set initial value
    setFlow(waterDataService.getRealTimeFlow());

    const interval = setInterval(() => {
      setFlow(waterDataService.getRealTimeFlow());
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex items-baseline gap-2">
      <span className="text-7xl font-bold tracking-tighter tabular-nums">
        {flow.toFixed(2)}
      </span>
      <span className="text-2xl text-primary-foreground/80">L/min</span>
    </div>
  );
}
