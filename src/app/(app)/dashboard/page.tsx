
'use client';

import {
  Card,
  CardDescription,
} from '@/components/ui/card';
import RealTimeFlow from '@/components/app/dashboard/real-time-flow';
import WaterDropletGauge from '@/components/app/dashboard/water-droplet-gauge';
import StatsCards from '@/components/app/dashboard/stats-cards';
import UsageLimitCard from '@/components/app/dashboard/usage-limit-card';
import RecentAlertsCard from '@/components/app/dashboard/recent-alerts-card';
import { useState, useEffect } from 'react';
import { ref, onValue } from 'firebase/database';
import { useDatabase } from '@/firebase/provider';
import { waterDataService } from '@/lib/data';
import { getWaterUsageStatsAction } from '@/lib/actions';
import type { WaterUsageStats } from '@/ai/flows/historical-water-data';

export default function DashboardPage() {
  const database = useDatabase();
  const [flowRate, setFlowRate] = useState(0);
  const [usageStats, setUsageStats] = useState<WaterUsageStats>({
    today: null,
    yesterday: null,
    weeklyAverage: null,
    monthlyTotal: null,
  });

  const settings = waterDataService.getUserSettings();
  const dailyLimit = settings.dailyLimit;

  useEffect(() => {
    if (!database) return;

    // --- Refs to specific database nodes ---
    const flowRateRef = ref(database, 'FlowSensor/FlowRate');

    // --- Firebase Listeners and Fetches ---
    const unsubscribeFlowRate = onValue(flowRateRef, (snapshot) => {
        const newFlowRate = snapshot.val();
        if (newFlowRate !== null && typeof newFlowRate === 'number') {
            setFlowRate(newFlowRate);
        }
    });
    
    const fetchAllStats = async () => {
      const stats = await getWaterUsageStatsAction();
      setUsageStats(stats);
      console.log("Fetched all usage stats:", stats);
    };

    fetchAllStats();

    // Re-fetch historical stats periodically
    const intervalId = setInterval(fetchAllStats, 30000); 

    return () => {
      unsubscribeFlowRate();
      clearInterval(intervalId);
    };
  }, [database]);

  const totalLiters = usageStats.today;
  const isLeakDetected = flowRate > 2.0;

  return (
    <div className="space-y-6">
      <Card className="relative col-span-4 bg-gradient-to-br from-cyan-400 to-blue-600 text-white shadow-lg overflow-hidden">
        <div className="bubbles">
            {[...Array(7)].map((_, i) => (
                <div key={i} className="bubble" />
            ))}
        </div>
        <div className="relative grid grid-cols-1 md:grid-cols-3 items-center">
          <div className="p-8 space-y-4 md:col-span-2">
            <div>
              <CardDescription className="text-blue-100">
                Real-Time Water Flow
              </CardDescription>
              <RealTimeFlow flow={flowRate} />
            </div>
            <div>
              <CardDescription className="text-blue-100">
                Today's Total Consumption
              </CardDescription>
              {totalLiters !== null ? (
                <p className="text-5xl font-bold tracking-tight">
                  {totalLiters.toFixed(1)}{' '}
                  <span className="text-3xl font-medium text-blue-100">
                    Liters
                  </span>
                </p>
              ) : (
                <p className="text-2xl font-bold tracking-tight text-blue-100">No data available</p>
              )}
            </div>
          </div>
          <div className="relative flex flex-col items-center justify-center p-8 h-full">
             <div className="absolute inset-0 bg-white/10 backdrop-blur-sm md:rounded-l-full"></div>
             <div className="relative">
                <WaterDropletGauge current={totalLiters || 0} limit={dailyLimit} />
                <p className="text-center mt-2 text-sm text-blue-100">of {dailyLimit}L Daily Limit</p>
             </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <StatsCards stats={usageStats} />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
            <UsageLimitCard current={totalLiters || 0} limit={dailyLimit} />
        </div>
        <div className="lg:col-span-2">
           <RecentAlertsCard consumption={totalLiters || 0} limit={dailyLimit} isLeak={isLeakDetected} />
        </div>
      </div>
    </div>
  );
}

    