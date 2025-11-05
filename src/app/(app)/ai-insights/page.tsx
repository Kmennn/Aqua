'use client';

import { useState, useEffect } from 'react';
import { Lightbulb } from 'lucide-react';
import {
  AIInsightsContent,
  AIInsightsContentSkeleton,
} from '@/components/app/ai-insights/ai-insights-content';
import { getAITipsAction } from '@/lib/actions';
import { waterDataService } from '@/lib/data';
import { PersonalizedWaterConservationTipsOutput } from '@/ai/flows/personalized-water-conservation-tips';
import { useDatabase } from '@/firebase';
import { ref, onValue } from 'firebase/database';

export default function AiInsightsPage() {
  const database = useDatabase();
  const [tips, setTips] =
    useState<PersonalizedWaterConservationTipsOutput | null>(null);
  const [loading, setLoading] = useState(true);
  const [totalLiters, setTotalLiters] = useState(0);
  const [flowRate, setFlowRate] = useState(0);
  
  useEffect(() => {
    if (!database) return;

    const totalLitersRef = ref(database, 'FlowSensor/TotalLiters');
    const flowRateRef = ref(database, 'FlowSensor/FlowRate');

    const unsubscribeTotalLiters = onValue(totalLitersRef, (snapshot) => {
      const data = snapshot.val();
      if (data !== null) setTotalLiters(data);
    });

    const unsubscribeFlowRate = onValue(flowRateRef, (snapshot) => {
      const data = snapshot.val();
      if (data !== null) setFlowRate(data);
    });

    return () => {
      unsubscribeTotalLiters();
      unsubscribeFlowRate();
    };
  }, [database]);

  useEffect(() => {
    async function fetchTips() {
      if (totalLiters === 0) return; // Don't fetch tips if we have no data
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
    fetchTips();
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
