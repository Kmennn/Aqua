'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { waterDataService } from '@/lib/data';

export default function UsageLimitCard() {
  const { current, limit } = waterDataService.getProgressBarData();
  const percentage = (current / limit) * 100;
  const isOverLimit = percentage > 100;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Water Usage Limit</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <Progress value={Math.min(percentage, 100)} indicatorClassName={isOverLimit ? 'bg-destructive' : 'bg-primary'} />
          <div className="flex justify-between text-sm text-muted-foreground">
            <span>Used: {current.toFixed(1)} L</span>
            <span>Limit: {limit} L</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
