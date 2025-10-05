'use client';

import {
  Card,
  CardDescription,
} from '@/components/ui/card';
import { waterDataService } from '@/lib/data';
import RealTimeFlow from '@/components/app/dashboard/real-time-flow';
import WaterDropletGauge from '@/components/app/dashboard/water-droplet-gauge';
import StatsCards from '@/components/app/dashboard/stats-cards';
import UsageLimitCard from '@/components/app/dashboard/usage-limit-card';
import RecentAlertsCard from '@/components/app/dashboard/recent-alerts-card';
import { useState, useEffect } from 'react';

export default function DashboardPage() {
  const [data, setData] = useState({
    current: 0,
    limit: 0,
    consumption: 0,
  });
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
    const { current, limit } = waterDataService.getProgressBarData();
    const consumption = waterDataService.getTodayConsumption();
    setData({ current, limit, consumption });
  }, []);

  return (
    <div className="space-y-6">
      <Card className="relative col-span-4 bg-gradient-to-br from-cyan-400 to-blue-600 text-white shadow-lg overflow-hidden">
        {isClient && (
            <div className="bubbles">
                {[...Array(7)].map((_, i) => (
                    <div key={i} className="bubble" />
                ))}
            </div>
        )}
        <div className="relative grid grid-cols-1 md:grid-cols-3 items-center">
          <div className="p-8 space-y-4 md:col-span-2">
            <div>
              <CardDescription className="text-blue-100">
                Real-Time Water Flow
              </CardDescription>
              <RealTimeFlow />
            </div>
            <div>
              <CardDescription className="text-blue-100">
                Today's Total Consumption
              </CardDescription>
              <p className="text-5xl font-bold tracking-tight">
                {data.consumption.toFixed(1)}{' '}
                <span className="text-3xl font-medium text-blue-100">
                  Liters
                </span>
              </p>
            </div>
          </div>
          <div className="relative flex flex-col items-center justify-center p-8 h-full">
             <div className="absolute inset-0 bg-white/10 backdrop-blur-sm md:rounded-l-full"></div>
             <div className="relative">
                <WaterDropletGauge current={data.current} limit={data.limit} />
                <p className="text-center mt-2 text-sm text-blue-100">of {data.limit}L Daily Limit</p>
             </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <StatsCards />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
            <UsageLimitCard />
        </div>
        <div className="lg:col-span-2">
           <RecentAlertsCard />
        </div>
      </div>
    </div>
  );
}
