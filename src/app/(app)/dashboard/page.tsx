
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
import { ref, onValue, get, child } from 'firebase/database';
import { useDatabase } from '@/firebase/provider';
import { waterDataService } from '@/lib/data';
import { getWaterUsageStatsAction } from '@/lib/actions';

export default function DashboardPage() {
  const database = useDatabase();
  const [totalLiters, setTotalLiters] = useState<number | null>(null);
  const [flowRate, setFlowRate] = useState(0);
  const [usageStats, setUsageStats] = useState<{
    yesterday: number | null;
    weeklyAverage: number;
    monthlyTotal: number;
  }>({
    yesterday: null,
    weeklyAverage: 0,
    monthlyTotal: 0,
  });

  const settings = waterDataService.getUserSettings();
  const dailyLimit = settings.dailyLimit;

  useEffect(() => {
    if (!database) return;

    // --- Diagnostic: List all date keys under /FlowLogs/ ---
    const dbRef = ref(database);
    get(child(dbRef, "FlowLogs")).then(snapshot => {
      if (snapshot.exists()) {
        console.log("Existing date keys in /FlowLogs/:", Object.keys(snapshot.val()));
      } else {
        console.log("No FlowLogs node found to list keys.");
      }
    }).catch(error => console.error("Error listing FlowLogs keys:", error));


    // --- Date Calculations with specified Timezone ---
    const now = new Date();
    const todayDate = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
    const todayKey = todayDate.toISOString().split('T')[0];

    const yesterdayDate = new Date(todayDate);
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterdayKey = yesterdayDate.toISOString().split('T')[0];
    
    // --- Debugging logs to verify paths ---
    console.log("Today Path →", `/FlowLogs/${todayKey}/TotalVolume`);
    console.log("Yesterday Path →", `/FlowLogs/${yesterdayKey}/TotalVolume`);

    // --- Refs to specific database nodes ---
    const flowRateRef = ref(database, 'FlowSensor/FlowRate');
    const todayLitersRef = ref(database, `/FlowLogs/${todayKey}/TotalVolume`);
    const yesterdayLitersRef = ref(database, `/FlowLogs/${yesterdayKey}/TotalVolume`);

    // --- Firebase Listeners and Fetches ---
    const unsubscribeFlowRate = onValue(flowRateRef, (snapshot) => {
        const newFlowRate = snapshot.val();
        if (newFlowRate !== null && typeof newFlowRate === 'number') {
            setFlowRate(newFlowRate);
        }
    });
    
    const unsubscribeTotalLiters = onValue(todayLitersRef, (snapshot) => {
        if (snapshot.exists()) {
            setTotalLiters(snapshot.val());
        } else {
            console.warn("⚠️ No data for today. Check key format or timezone.", `Path: /FlowLogs/${todayKey}/TotalVolume`);
            setTotalLiters(null);
        }
    });

    const fetchYesterdayAndStats = async () => {
      // Fetch yesterday's usage directly
      const yesterdaySnapshot = await get(yesterdayLitersRef);
      const yesterdayUsage = yesterdaySnapshot.exists() ? yesterdaySnapshot.val() : null;
      if (!yesterdaySnapshot.exists()) {
         console.warn("⚠️ No data for yesterday. Check key format or timezone.", `Path: /FlowLogs/${yesterdayKey}/TotalVolume`);
      }

      // Fetch weekly and monthly stats from server action
      const otherStats = await getWaterUsageStatsAction();

      setUsageStats({
        yesterday: yesterdayUsage,
        weeklyAverage: otherStats.weeklyAverage,
        monthlyTotal: otherStats.monthlyTotal,
      });
    };

    fetchYesterdayAndStats();

    // Re-fetch historical stats periodically
    const intervalId = setInterval(fetchYesterdayAndStats, 3600000); 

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
