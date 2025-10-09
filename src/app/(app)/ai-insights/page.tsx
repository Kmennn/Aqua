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

export default function AiInsightsPage() {
  const [tips, setTips] =
    useState<PersonalizedWaterConservationTipsOutput | null>(null);
  const [loading, setLoading] = useState(true);
  const [leakDetected, setLeakDetected] = useState(false);

  useEffect(() => {
    async function fetchTips() {
      try {
        const { leakDetected: isLeakDetected } = waterDataService.getAiInput();
        setLeakDetected(isLeakDetected);
        const fetchedTips = await getAITipsAction();
        setTips(fetchedTips);
      } catch (error) {
        console.error('Failed to fetch AI tips:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchTips();
  }, []);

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
        <AIInsightsContent tips={tips!} leakDetected={leakDetected} />
      )}
    </div>
  );
}
