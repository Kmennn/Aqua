'use client';

import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter
} from '@/components/ui/card';
import { type PersonalizedWaterConservationTipsOutput } from '@/ai/flows/personalized-water-conservation-tips';
import { TrendingUp } from 'lucide-react';

interface InsightsGridProps {
  tips: PersonalizedWaterConservationTipsOutput;
}

export function InsightsGrid({ tips }: InsightsGridProps) {
  if (!tips || tips.length === 0) {
    return <p className="text-muted-foreground">No tips available at the moment.</p>;
  }

  return (
    <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-3">
      {tips.map((tip, index) => (
        <Card
          key={index}
          className="flex flex-col transition-all duration-300 hover:shadow-lg hover:-translate-y-1"
        >
          <CardHeader>
            <CardTitle>{tip.title}</CardTitle>
            <CardDescription>{tip.description}</CardDescription>
          </CardHeader>
          <CardFooter className="mt-auto bg-muted/50 p-4 rounded-b-lg">
            <div className="flex items-center gap-2 text-sm">
                <TrendingUp className="h-4 w-4 text-emerald-500" />
                <span className="font-medium">Estimated Savings:</span>
                <span className="text-muted-foreground">{tip.estimatedSavings}</span>
            </div>
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}
