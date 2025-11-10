
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { WaterUsageStats } from '@/ai/flows/historical-water-data';

type Stat = {
  title: string;
  value: string;
  unit: string;
};

interface StatsCardsProps {
  stats: WaterUsageStats
}

export default function StatsCards({ stats }: StatsCardsProps) {
  
  const displayStats: Stat[] = [
    {
      title: "Yesterday's Usage",
      value: stats.yesterday !== null ? stats.yesterday.toFixed(1) : 'No data available',
      unit: stats.yesterday !== null ? 'L' : '',
    },
    {
      title: 'Weekly Average',
      value: stats.weeklyAverage !== null ? stats.weeklyAverage.toFixed(1) : 'No data available',
      unit: stats.weeklyAverage !== null ? 'L' : '',
    },
    {
      title: 'Monthly Total',
      value: stats.monthlyTotal !== null ? stats.monthlyTotal.toFixed(1) : 'No data available',
      unit: stats.monthlyTotal !== null ? 'L' : '',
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
            <div className={`font-bold ${stat.value === 'No data available' ? 'text-lg' : 'text-3xl'}`}>
              {stat.value}
              {stat.unit && <span className="text-xl font-normal text-muted-foreground ml-1">
                {stat.unit}
              </span>}
            </div>
            <p className="text-xs text-muted-foreground h-4">
              {/* Placeholder for future comparison text */}
            </p>
          </CardContent>
        </Card>
      ))}
    </>
  );
}

    