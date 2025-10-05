'use client';

import { useState } from 'react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import {
  ChartContainer,
  ChartTooltipContent,
  ChartConfig,
} from '@/components/ui/chart';
import { waterDataService } from '@/lib/data';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

type Period = 'Day' | 'Week' | 'Month';

const chartConfig = {
  usage: {
    label: 'Usage (L)',
    color: 'hsl(var(--primary))',
  },
} satisfies ChartConfig;

export function HistoricalChart() {
  const [period, setPeriod] = useState<Period>('Week');
  const chartData = waterDataService.getHistoricalData(period);

  return (
    <div className="space-y-4">
      <Tabs
        value={period}
        onValueChange={(value) => setPeriod(value as Period)}
        className="w-full"
      >
        <TabsList className="grid w-full grid-cols-3 max-w-xs mx-auto">
          <TabsTrigger value="Day">Day</TabsTrigger>
          <TabsTrigger value="Week">Week</TabsTrigger>
          <TabsTrigger value="Month">Month</TabsTrigger>
        </TabsList>
      </Tabs>
      <div className="h-[400px] w-full">
        <ChartContainer config={chartConfig}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="name"
                tickLine={false}
                tickMargin={10}
                axisLine={false}
                stroke="hsl(var(--foreground))"
              />
              <YAxis
                stroke="hsl(var(--foreground))"
                tickLine={false}
                axisLine={false}
                tickMargin={10}
                unit=" L"
              />
              <Tooltip
                cursor={{ fill: 'hsla(var(--primary), 0.1)' }}
                content={<ChartTooltipContent />}
              />
              <Bar dataKey="usage" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>
      </div>
    </div>
  );
}
