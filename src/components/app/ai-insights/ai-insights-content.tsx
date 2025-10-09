'use client';

import { AlertTriangle } from 'lucide-react';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/components/ui/alert';
import { InsightsGrid } from '@/components/app/ai-insights/insights-grid';
import { Card, CardHeader, CardFooter } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { PersonalizedWaterConservationTipsOutput } from '@/ai/flows/personalized-water-conservation-tips';

interface AIInsightsContentProps {
  tips: PersonalizedWaterConservationTipsOutput;
  leakDetected: boolean;
}

export function AIInsightsContent({
  tips,
  leakDetected,
}: AIInsightsContentProps) {
  return (
    <>
      {leakDetected && (
        <Alert variant="destructive" className="animate-pulse">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle className="text-lg font-bold">
            Critical Alert: Potential Leak Detected!
          </AlertTitle>
          <AlertDescription>
            Our system has detected a continuous water flow, which strongly
            indicates a leak in your home. We recommend you inspect faucets,
            toilets, and pipes immediately. The tips below may provide further
            guidance.
          </AlertDescription>
        </Alert>
      )}
      <InsightsGrid tips={tips} />
    </>
  );
}

export function AIInsightsContentSkeleton() {
  return (
    <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-3">
      {[...Array(3)].map((_, index) => (
        <Card key={index} className="flex flex-col">
          <CardHeader>
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-full mt-2" />
            <Skeleton className="h-4 w-5/6 mt-1" />
          </CardHeader>
          <CardFooter className="mt-auto bg-muted/50 p-4 rounded-b-lg">
            <Skeleton className="h-5 w-1/2" />
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}
