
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
import { ref, onValue, get } from 'firebase/database';
import { useDatabase } from '@/firebase/provider';
import { waterDataService } from '@/lib/data';
import { getWaterUsageStatsAction } from '@/lib/actions';

export default function DashboardPage() {
  const database = useDatabase();
  const [totalLiters, setTotalLiters] = useState(0);
  const [flowRate, setFlowRate] = useState(0);
  const [usageStats, setUsageStats] = useState<{
    yesterday: number | null;
    weeklyAverage: number;
    monthlyTotal: number;
  }>({
    yesterday: 0,
    weeklyAverage: 0,
    monthlyTotal: 0,
  });

  const settings = waterDataService.getUserSettings();
  const dailyLimit = settings.dailyLimit;

  useEffect(() => {
    if (!database) return;

    const flowRateRef = ref(database, 'FlowSensor/FlowRate');
    const today = new Date();
    const todayKey = today.toISOString().split('T')[0];
    const totalLitersRef = ref(database, `FlowLogs/${todayKey}/TotalVolume`);

    const unsubscribeFlowRate = onValue(flowRateRef, (snapshot) => {
        const newFlowRate = snapshot.val();
        if (newFlowRate !== null && typeof newFlowRate === 'number') {
            setFlowRate(newFlowRate);
        }
    });
    
    const unsubscribeTotalLiters = onValue(totalLitersRef, (snapshot) => {
        const newTotalLiters = snapshot.val();
        if (newTotalLiters !== null && typeof newTotalLiters === 'number') {
            setTotalLiters(newTotalLiters);
        }
    });

    const fetchStats = async () => {
      // Fetch yesterday's usage directly as requested
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const formattedYesterday = yesterday.toISOString().split('T')[0];
      const yesterdayRef = ref(database, `FlowLogs/${formattedYesterday}/TotalVolume`);
      
      const yesterdaySnapshot = await get(yesterdayRef);
      const yesterdayUsage = yesterdaySnapshot.exists() ? yesterdaySnapshot.val() : null;

      // Fetch weekly and monthly stats from server action
      const otherStats = await getWaterUsageStatsAction();

      setUsageStats({
        yesterday: yesterdayUsage,
        weeklyAverage: otherStats.weeklyAverage,
        monthlyTotal: otherStats.monthlyTotal,
      });
    };

    fetchStats();

    // Re-fetch historical stats periodically
    const intervalId = setInterval(fetchStats, 3600000); 

    return () => {
      unsubscribeFlowRate();
      unsubscribeTotalLiters();
      clearInterval(intervalId);
    };
  }, [database]);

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
              <p className="text-5xl font-bold tracking-tight">
                {totalLiters.toFixed(1)}{' '}
                <span className="text-3xl font-medium text-blue-100">
                  Liters
                </span>
              </p>
            </div>
          </div>
          <div className="relative flex flex-col items-center justify-center p-8 h-full">
             <div className="absolute inset-0 bg-white/10 backdrop-blur-sm md:rounded-l-full"></div>
             <div className="relative">
                <WaterDropletGauge current={totalLiters} limit={dailyLimit} />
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
            <UsageLimitCard current={totalLiters} limit={dailyLimit} />
        </div>
        <div className="lg:col-span-2">
           <RecentAlertsCard consumption={totalLiters} limit={dailyLimit} isLeak={isLeakDetected} />
        </div>
      </div>
    </div>
  );
}
