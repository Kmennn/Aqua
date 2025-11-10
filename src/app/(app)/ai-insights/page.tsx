'use client';

import { useState, useEffect } from 'react';
import { Lightbulb } from 'lucide-react';
import {
  AIInsightsContent,
  AIInsightsContentSkeleton,
} from '@/components/app/ai-insights/ai-insights-content';
import { getUsageInsightsAction, getWaterUsageStatsAction } from '@/lib/actions';
import { ref, onValue } from 'firebase/database';
import { useDatabase } from '@/firebase';
import { type UsageInsightsOutput } from '@/ai/flows/usage-insights';
import { type WaterUsageStats } from '@/ai/flows/historical-water-data';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertTriangle } from 'lucide-react';

export default function AiInsightsPage() {
  const database = useDatabase();
  const [insights, setInsights] = useState<UsageInsightsOutput | null>(null);
  const [loading, setLoading] = useState(true);
  const [isLeakDetected, setIsLeakDetected] = useState(false);

  useEffect(() => {
    async function fetchInsights() {
      setLoading(true);
      try {
        // First, get the latest stats
        const stats: WaterUsageStats = await getWaterUsageStatsAction();
        // Then, get the insights based on those stats
        const fetchedInsights = await getUsageInsightsAction(stats);
        setInsights(fetchedInsights);
      } catch (error) {
        console.error('Failed to fetch AI insights:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchInsights();
    // Refresh insights every 30 seconds
    const intervalId = setInterval(fetchInsights, 30000);

    return () => clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (!database) return;
    const flowRateRef = ref(database, 'FlowSensor/FlowRate');
    const unsubscribe = onValue(flowRateRef, (snapshot) => {
      const flowRate = snapshot.val();
      // Simple leak detection: continuous flow for a period
      if (typeof flowRate === 'number' && flowRate > 2.0) {
        setIsLeakDetected(true);
      } else {
        setIsLeakDetected(false);
      }
    });
    return () => unsubscribe();
  }, [database]);

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <Lightbulb className="h-8 w-8 text-primary" />
        <h1 className="text-3xl font-bold tracking-tight">AI Insights</h1>
      </div>

      <p className="text-muted-foreground">
        Based on your water usage patterns, our AI has generated these
        personalized insights to help you understand and manage your consumption.
      </p>

      {isLeakDetected && (
        <Alert variant="destructive" className="animate-pulse">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle className="text-lg font-bold">
            Critical Alert: Potential Leak Detected!
          </AlertTitle>
          <AlertDescription>
            Our system has detected a continuous water flow, which strongly
            indicates a leak in your home. We recommend you inspect faucets,
            toilets, and pipes immediately.
          </AlertDescription>
        </Alert>
      )}

      {loading ? (
        <AIInsightsContentSkeleton />
      ) : (
        <AIInsightsContent insights={insights!} />
      )}
    </div>
  );
}
