import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { waterDataService } from '@/lib/data';
import { ArrowDown, ArrowUp } from 'lucide-react';

type Stat = {
  title: string;
  value: string;
  unit: string;
  change: number;
  changeText: string;
};

export default function StatsCards() {
  const statsData = waterDataService.getUsageStats();

  const stats: Stat[] = [
    {
      title: "Yesterday's Usage",
      value: statsData.yesterday.toFixed(1),
      unit: 'L',
      change: 5,
      changeText: 'vs yesterday',
    },
    {
      title: 'Weekly Average',
      value: statsData.weeklyAverage.toFixed(1),
      unit: 'L',
      change: -2,
      changeText: 'vs last week',
    },
    {
      title: 'Monthly Total',
      value: (statsData.monthlyTotal / 1000).toFixed(2),
      unit: 'm³',
      change: 8,
      changeText: 'vs last month',
    },
  ];

  return (
    <>
      {stats.map((stat, index) => (
        <Card
          key={stat.title}
          className="shadow-sm hover:shadow-md transition-shadow duration-300"
        >
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {stat.title}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {stat.value}
              <span className="text-xl font-normal text-muted-foreground ml-1">
                {stat.unit}
              </span>
            </div>
            <div
              className={`text-xs flex items-center gap-1 ${
                stat.change >= 0 ? 'text-red-500' : 'text-green-500'
              }`}
            >
              {stat.change >= 0 ? (
                <ArrowUp className="h-3 w-3" />
              ) : (
                <ArrowDown className="h-3 w-3" />
              )}
              <span>
                {stat.change}% {stat.changeText}
              </span>
            </div>
          </CardContent>
        </Card>
      ))}
    </>
  );
}