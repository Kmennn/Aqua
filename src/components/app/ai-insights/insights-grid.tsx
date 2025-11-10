'use client';

import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  CardContent,
} from '@/components/ui/card';
import { type UsageInsightsOutput } from '@/ai/flows/usage-insights';

interface InsightsGridProps {
  insights: UsageInsightsOutput;
}

export function InsightsGrid({ insights }: InsightsGridProps) {
  if (!insights || insights.length === 0) {
    return (
      <p className="text-muted-foreground">
        No insights available at the moment.
      </p>
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-3">
      {insights.map((insight) => (
        <Card
          key={insight.id}
          className="flex flex-col transition-all duration-300 hover:shadow-lg hover:-translate-y-1"
        >
          <CardHeader>
            <CardTitle>{insight.title}</CardTitle>
          </CardHeader>
          <CardContent>
            <CardDescription>{insight.message}</CardDescription>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
