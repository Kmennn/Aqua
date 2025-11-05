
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
import { useState, useEffect, useRef } from 'react';
import { ref, onValue } from 'firebase/database';
import { useDatabase } from '@/firebase/provider';
import { waterDataService } from '@/lib/data';

export default function DashboardPage() {
  const database = useDatabase();
  const [totalLiters, setTotalLiters] = useState(0);
  const [flowRate, setFlowRate] = useState(0);
  const lastTimestampRef = useRef<number>(Date.now());

  const settings = waterDataService.getUserSettings();
  const dailyLimit = settings.dailyLimit;

  useEffect(() => {
    if (!database) return;

    const flowRateRef = ref(database, 'FlowSensor/FlowRate');

    const unsubscribeFlowRate = onValue(
      flowRateRef,
      (snapshot) => {
        const newFlowRate = snapshot.val();
        if (newFlowRate !== null && typeof newFlowRate === 'number') {
          const now = Date.now();
          const timeElapsedSeconds = (now - lastTimestampRef.current) / 1000;
          
          const consumptionSinceLastUpdate = (flowRate / 60) * timeElapsedSeconds;

          setTotalLiters((prevTotal) => prevTotal + consumptionSinceLastUpdate);
          setFlowRate(newFlowRate);

          lastTimestampRef.current = now;
        }
      },
      (error) => {
        console.error('Error fetching Flow Rate from RTDB:', error);
      }
    );

    const now = new Date();
    const night = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
        0, 0, 0
    );
    const msToMidnight = night.getTime() - now.getTime();
    const timeoutId = setTimeout(() => setTotalLiters(0), msToMidnight);

    return () => {
      unsubscribeFlowRate();
      clearTimeout(timeoutId);
    };
  }, [database, flowRate]); 

  // Calculate stats based on historical data
  const weeklyData = waterDataService.getHistoricalData('Week');
  const yesterdayUsage = weeklyData.length > 1 ? weeklyData[weeklyData.length - 2].usage : 0;
  const weeklyAverage = weeklyData.reduce((acc, day) => acc + day.usage, 0) / (weeklyData.length || 1);
  
  const monthlyData = waterDataService.getHistoricalData('Month');
  // Use the last available month as a mock monthly total
  const monthlyTotal = monthlyData.length > 0 ? monthlyData[monthlyData.length-1].usage : 0;

  const usageStats = {
      yesterday: yesterdayUsage,
      weeklyAverage: weeklyAverage,
      monthlyTotal: monthlyTotal,
  }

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
