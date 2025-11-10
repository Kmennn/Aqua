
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
import { Info } from 'lucide-react';
import { type HistoricalData, type Period } from '@/ai/flows/historical-water-data';
import { Skeleton } from '@/components/ui/skeleton';


const chartConfig = {
  usage: {
    label: 'Water Usage (Liters)',
    color: 'hsl(var(--primary))',
  },
} satisfies ChartConfig;

interface HistoricalChartProps {
    period: Period;
    data: HistoricalData[];
    loading: boolean;
}

export function HistoricalChart({ period, data: chartData, loading }: HistoricalChartProps) {
  
  if (loading) {
    return <Skeleton className="h-[500px] w-full" />
  }

  if (chartData.length === 0) {
    return (
      <div className="h-[500px] w-full flex flex-col items-center justify-center gap-4 bg-muted/50 rounded-lg">
          <Info className='h-10 w-10 text-muted-foreground' />
          <p className='text-muted-foreground text-center max-w-sm'>
            No historical data available for the selected period. Ensure your sensor is logging data to the 'FlowLogs' path in your database.
          </p>
      </div>
    )
  }
  
  const maxUsage = Math.max(...chartData.map(d => d.usage));
  const yAxisDomain = [0, Math.ceil(maxUsage / 10) * 10 || 10];
  
  const chartWidth = period === 'Day' ? Math.max(100, chartData.length * 50) : 100;


  return (
      <div className="h-[500px] w-full overflow-x-auto">
        <ChartContainer config={chartConfig} className="w-full h-full min-w-[600px]">
          <ResponsiveContainer width={`${chartWidth}%`} height="100%">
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
                interval={period === 'Day' ? 'preserveStartEnd' : 0}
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
