'use client';

import { useState, useEffect, useRef } from 'react';
import { Lightbulb } from 'lucide-react';
import {
  AIInsightsContent,
  AIInsightsContentSkeleton,
} from '@/components/app/ai-insights/ai-insights-content';
import { getAITipsAction } from '@/lib/actions';
import { useDatabase } from '@/firebase';
import { ref, onValue } from 'firebase/database';
import { PersonalizedWaterConservationTipsOutput } from '@/ai/flows/personalized-water-conservation-tips';

export default function AiInsightsPage() {
  const database = useDatabase();
  const [tips, setTips] =
    useState<PersonalizedWaterConservationTipsOutput | null>(null);
  const [loading, setLoading] = useState(true);
  const [totalLiters, setTotalLiters] = useState(0);
  const [flowRate, setFlowRate] = useState(0);
  const lastTimestampRef = useRef<number>(Date.now());
  
  useEffect(() => {
    if (!database) return;

    const flowRateRef = ref(database, 'FlowSensor/FlowRate');

    const unsubscribeFlowRate = onValue(flowRateRef, (snapshot) => {
        const newFlowRate = snapshot.val();
        if (newFlowRate !== null && typeof newFlowRate === 'number') {
          const now = Date.now();
          const timeElapsedSeconds = (now - lastTimestampRef.current) / 1000;
          
          // flowRate is in Liters Per Minute, so we calculate consumption for the elapsed time.
          const consumptionSinceLastUpdate = (flowRate / 60) * timeElapsedSeconds;

          setTotalLiters((prevTotal) => prevTotal + consumptionSinceLastUpdate);
          setFlowRate(newFlowRate);

          lastTimestampRef.current = now;
        }
    });
    
    // Reset total consumption at midnight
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

  useEffect(() => {
    async function fetchTips() {
      if (totalLiters === 0 && flowRate === 0) return; // Don't fetch tips if we have no data
      setLoading(true);
      try {
        const isLeakDetected = flowRate > 2.0; // Simple leak detection logic
        const fetchedTips = await getAITipsAction(totalLiters, isLeakDetected);
        setTips(fetchedTips);
      } catch (error) {
        console.error('Failed to fetch AI tips:', error);
      } finally {
        setLoading(false);
      }
    }
    // Fetch tips when totalLiters has a meaningful value or flowRate changes
    if (totalLiters > 1 || flowRate > 0) {
        fetchTips();
    }
  }, [totalLiters, flowRate]);
  
  const isLeakDetected = flowRate > 2.0;

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <Lightbulb className="h-8 w-8 text-primary" />
        <h1 className="text-3xl font-bold tracking-tight">AI Insights</h1>
      </div>

      <p className="text-muted-foreground">
        Based on your water usage patterns, our AI has generated these
        personalized tips to help you conserve water.
      </p>

      {loading ? (
        <AIInsightsContentSkeleton />
      ) : (
        <AIInsightsContent tips={tips!} leakDetected={isLeakDetected} />
      )}
    </div>
  );
}
