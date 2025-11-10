'use client';

import { InsightsGrid } from '@/components/app/ai-insights/insights-grid';
import { Card, CardHeader, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { type UsageInsightsOutput } from '@/ai/flows/usage-insights';

interface AIInsightsContentProps {
  insights: UsageInsightsOutput;
}

export function AIInsightsContent({ insights }: AIInsightsContentProps) {
  return <InsightsGrid insights={insights} />;
}

export function AIInsightsContentSkeleton() {
  return (
    <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-3">
      {[...Array(3)].map((_, index) => (
        <Card key={index} className="flex flex-col">
          <CardHeader>
            <Skeleton className="h-6 w-1/2" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-4 w-full mt-2" />
            <Skeleton className="h-4 w-5/6 mt-1" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
