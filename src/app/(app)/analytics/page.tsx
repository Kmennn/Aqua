
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Download, Sunrise, Sunset, ArrowDown, ArrowUp } from 'lucide-react';
import { HistoricalChart, type Period } from '@/components/app/analytics/historical-chart';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { waterDataService } from '@/lib/data';
import type { HistoricalData } from '@/lib/types';
import { useDatabase } from '@/firebase';

export default function AnalyticsPage() {
  const [period, setPeriod] = useState<Period>('Week');
  const [historicalData, setHistoricalData] = useState<HistoricalData[]>([]);
  const [comparison, setComparison] = useState({
    current: 0,
    previous: 0,
    change: 0,
  });
  const database = useDatabase();

  useEffect(() => {
    if (!database) return;
  
    const fetchData = async () => {
      const data = await waterDataService.getHistoricalData(period, database);
      setHistoricalData(data);
    };

    fetchData();

    // Setup comparison data (can also be derived from real data in a real app)
    // For now, keeping it simple
    if (period === 'Week') {
        // This could be calculated from getHistoricalData for the previous week
        setComparison({ current: 1630, previous: 1863, change: -12.5 });
    }

  }, [period, database]);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Analytics</h1>
        <Button>
          <Download className="mr-2 h-4 w-4" />
          Download Monthly PDF
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Historical Usage</CardTitle>
          <Tabs
            value={period}
            onValueChange={(value) => setPeriod(value as Period)}
            className="w-auto"
          >
            <TabsList>
              <TabsTrigger value="Day">Day</TabsTrigger>
              <TabsTrigger value="Week">Week</TabsTrigger>
              <TabsTrigger value="Month">Month</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>
        <CardContent>
          <HistoricalChart period={period} data={historicalData} />
        </CardContent>
      </Card>

      <div className="grid gap-8 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Peak Usage Analysis</CardTitle>
            <CardDescription>
              Understand when you use the most water.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4 p-4 rounded-lg bg-muted/50">
              <Sunrise className="h-8 w-8 text-yellow-500" />
              <div>
                <p className="font-semibold">Morning Peak</p>
                <p className="text-sm text-muted-foreground">
                  Your highest usage is typically between 7-9 AM.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4 p-4 rounded-lg bg-muted/50">
              <Sunset className="h-8 w-8 text-orange-500" />
              <div>
                <p className="font-semibold">Evening Peak</p>
                <p className="text-sm text-muted-foreground">
                  Usage also increases between 6-8 PM.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Comparison Tool</CardTitle>
            <CardDescription>
              Compare your usage to previous periods.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className='p-4 rounded-lg bg-muted/50'>
              <p className='text-sm text-muted-foreground'>This week vs. Last week</p>
              <div className='flex justify-between items-baseline mt-2'>
                <p className='text-4xl font-bold'>{comparison.current} <span className='text-2xl text-muted-foreground'>L</span></p>
                <div className={`flex items-center gap-1 text-lg font-semibold ${comparison.change < 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {comparison.change < 0 ? <ArrowDown className='h-5 w-5' /> : <ArrowUp className='h-5 w-5' />}
                  <span>{comparison.change}%</span>
                </div>
              </div>
              <p className='text-sm text-muted-foreground mt-2'>vs {comparison.previous} L in the previous period</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
