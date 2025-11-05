import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ArrowDown, ArrowUp } from 'lucide-react';

type Stat = {
  title: string;
  value: string;
  unit: string;
  change: number;
  changeText: string;
};

interface StatsCardsProps {
  stats: {
    yesterday: number;
    weeklyAverage: number;
    monthlyTotal: number;
  }
}

export default function StatsCards({ stats }: StatsCardsProps) {
  
  const displayStats: Stat[] = [
    {
      title: "Yesterday's Usage",
      value: stats.yesterday.toFixed(1),
      unit: 'L',
      change: 5, // Mock change data
      changeText: 'vs yesterday',
    },
    {
      title: 'Weekly Average',
      value: stats.weeklyAverage.toFixed(1),
      unit: 'L',
      change: -2, // Mock change data
      changeText: 'vs last week',
    },
    {
      title: 'Monthly Total',
      value: stats.monthlyTotal.toFixed(1),
      unit: 'L',
      change: 8, // Mock change data
      changeText: 'vs last month',
    },
  ];

  return (
    <>
      {displayStats.map((stat) => (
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
