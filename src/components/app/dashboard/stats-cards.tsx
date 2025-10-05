import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

import { waterDataService } from '@/lib/data';

type Stat = {
  title: string;
  value: string;
  unit: string;
};

export default function StatsCards() {
  const statsData = waterDataService.getUsageStats();

  const stats: Stat[] = [
    { title: "Yesterday's Usage", value: statsData.yesterday.toFixed(1), unit: 'L' },
    { title: 'Weekly Average', value: statsData.weeklyAverage.toFixed(1), unit: 'L/day' },
    { title: 'Monthly Total', value: statsData.monthlyTotal.toFixed(1), unit: 'L' },
  ];

  return (
    <>
      {stats.map((stat, index) => (
        <Card
          key={stat.title}
          className="shadow-md transition-all duration-300 hover:shadow-xl hover:-translate-y-1 animate-in fade-in-50"
          style={{ animationDelay: `${150 + index * 50}ms` }}
        >
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {stat.title}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stat.value}
              <span className="text-sm font-normal text-muted-foreground ml-1">
                {stat.unit}
              </span>
            </div>
          </CardContent>
        </Card>
      ))}
    </>
  );
}
