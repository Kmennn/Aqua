
'use client';

import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from 'recharts';
import {
  ChartContainer,
  ChartTooltipContent,
  ChartConfig,
  ChartLegendContent,
} from '@/components/ui/chart';
import { waterDataService } from '@/lib/data';
import { Info } from 'lucide-react';

export type Period = 'Day' | 'Week' | 'Month';

const chartConfig = {
  usage: {
    label: 'Water Usage (Liters)',
    color: 'hsl(var(--primary))',
  },
} satisfies ChartConfig;

interface HistoricalChartProps {
    period: Period;
}

export function HistoricalChart({ period }: HistoricalChartProps) {
  const chartData = waterDataService.getHistoricalData(period);
  
  if (period === 'Day' && chartData.length === 0) {
    return (
      <div className="h-[400px] w-full flex flex-col items-center justify-center gap-4 bg-muted/50 rounded-lg">
          <Info className='h-10 w-10 text-muted-foreground' />
          <p className='text-muted-foreground text-center max-w-sm'>
            Hourly data is not available. Real-time consumption is tracked for the current day, but not stored historically on an hourly basis.
          </p>
      </div>
    )
  }
  
  const maxUsage = Math.max(...chartData.map(d => d.usage));
  const yAxisDomain = [0, Math.ceil(maxUsage / 100) * 100 || 100];


  return (
      <div className="h-[400px] w-full">
        <ChartContainer config={chartConfig} className="w-full h-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart 
                data={chartData} 
                margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                accessibilityLayer
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="name"
                tickLine={false}
                tickMargin={10}
                axisLine={false}
                stroke="hsl(var(--muted-foreground))"
                fontSize={12}
              />
              <YAxis
                stroke="hsl(var(--muted-foreground))"
                tickLine={false}
                axisLine={false}
                tickMargin={10}
                tickFormatter={(value) => `${value}L`}
                fontSize={12}
                domain={yAxisDomain}
              />
              <Tooltip
                cursor={{ fill: 'hsla(var(--primary), 0.1)' }}
                content={<ChartTooltipContent indicator='dot' />}
              />
              <Legend content={<ChartLegendContent verticalAlign='top' align='center' />} />
              <Bar dataKey="usage" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} maxBarSize={60} />
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>
      </div>
  );
}
