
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

export default function DashboardPage() {
  const database = useDatabase();
  const [totalLiters, setTotalLiters] = useState(0);
  const [flowRate, setFlowRate] = useState(0);

  const settings = waterDataService.getUserSettings();
  const dailyLimit = settings.dailyLimit;

  useEffect(() => {
    if (!database) return;

    const totalLitersRef = ref(database, 'FlowSensor/TotalLiters');
    const flowRateRef = ref(database, 'FlowSensor/FlowRate');

    const unsubscribeTotalLiters = onValue(
      totalLitersRef,
      (snapshot) => {
        const data = snapshot.val();
        if (data !== null && typeof data === 'number') {
          setTotalLiters(data);
        }
      },
      (error) => {
        console.error('Error fetching Total Liters from RTDB:', error);
      }
    );

    const unsubscribeFlowRate = onValue(
      flowRateRef,
      (snapshot) => {
        const data = snapshot.val();
        if (data !== null && typeof data === 'number') {
          setFlowRate(data);
        }
      },
      (error) => {
        console.error('Error fetching Flow Rate from RTDB:', error);
      }
    );

    return () => {
      unsubscribeTotalLiters();
      unsubscribeFlowRate();
    };
  }, [database]);

  // Derive stats from live data
  const yesterdayUsage = totalLiters * 0.95; // Mocking yesterday's data for comparison
  const weeklyAverage = totalLiters * 6.8 / 7; // Mocking
  const monthlyTotal = totalLiters * 28; // Mocking

  const usageStats = {
      yesterday: yesterdayUsage,
      weeklyAverage: weeklyAverage,
      monthlyTotal: monthlyTotal,
  }

  // A simple heuristic for leak detection for the UI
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
