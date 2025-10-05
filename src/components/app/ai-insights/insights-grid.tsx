'use client';

import { useEffect, useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { getAITipsAction } from '@/lib/actions';
import { type PersonalizedWaterConservationTipsOutput } from '@/ai/flows/personalized-water-conservation-tips';
import { TrendingUp } from 'lucide-react';

export function InsightsGrid() {
  const [tips, setTips] = useState<PersonalizedWaterConservationTipsOutput>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchTips = async () => {
      try {
        setLoading(true);
        const result = await getAITipsAction();
        setTips(result);
      } catch (err) {
        setError('Failed to fetch AI-powered tips. Please try again later.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchTips();
  }, []);

  if (loading) {
    return <InsightsSkeleton />;
  }

  if (error) {
    return <p className="text-destructive">{error}</p>;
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

function InsightsSkeleton() {
  return (
    <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-3">
      {[...Array(3)].map((_, index) => (
        <Card key={index}>
          <CardHeader>
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-full mt-2" />
            <Skeleton className="h-4 w-5/6 mt-1" />
          </CardHeader>
          <CardFooter className="bg-muted/50 p-4 rounded-b-lg">
             <Skeleton className="h-5 w-1/2" />
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}
