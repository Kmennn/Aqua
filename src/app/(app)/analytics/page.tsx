
'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Download, Sunrise, Sunset, ArrowDown, ArrowUp, Info } from 'lucide-react';
import { HistoricalChart } from '@/components/app/analytics/historical-chart';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getHistoricalDataAction, getUsageAnalysisAction } from '@/lib/actions';
import { type Period, type HistoricalData, type UsageAnalysis } from '@/ai/flows/historical-water-data';
import { Skeleton } from '@/components/ui/skeleton';


export default function AnalyticsPage() {
  const [period, setPeriod] = useState<Period>('Day');
  const [historicalData, setHistoricalData] = useState<HistoricalData[]>([]);
  const [analysisData, setAnalysisData] = useState<UsageAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [analysisLoading, setAnalysisLoading] = useState(true);

  const fetchChartData = useCallback(async () => {
    setLoading(true);
    const data = await getHistoricalDataAction(period);
    setHistoricalData(data);
    setLoading(false);
  }, [period]);

  const fetchAnalysisData = useCallback(async () => {
    setAnalysisLoading(true);
    const data = await getUsageAnalysisAction();
    setAnalysisData(data);
    setAnalysisLoading(false);
  }, []);

  useEffect(() => {
    fetchChartData();
    fetchAnalysisData();
    const intervalId = setInterval(() => {
        fetchChartData();
        fetchAnalysisData();
    }, 30000); 

    return () => clearInterval(intervalId);
  }, [fetchChartData, fetchAnalysisData]);
  
  const comparisonChange = analysisData && analysisData.previousWeekTotal > 0
    ? ((analysisData.currentWeekTotal - analysisData.previousWeekTotal) / analysisData.previousWeekTotal) * 100
    : analysisData && analysisData.currentWeekTotal > 0 ? 100 : 0;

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
          <HistoricalChart period={period} data={historicalData} loading={loading} />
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
             {analysisLoading ? (
                <>
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-16 w-full" />
                </>
             ) : analysisData && (analysisData.morningPeak || analysisData.eveningPeak) ? (
                <>
                {analysisData.morningPeak && (
                    <div className="flex items-center gap-4 p-4 rounded-lg bg-muted/50">
                        <Sunrise className="h-8 w-8 text-yellow-500" />
                        <div>
                            <p className="font-semibold">Morning Peak</p>
                            <p className="text-sm text-muted-foreground">
                            Your highest usage is typically between {analysisData.morningPeak.time} ({analysisData.morningPeak.usage} L).
                            </p>
                        </div>
                    </div>
                )}
                {analysisData.eveningPeak && (
                    <div className="flex items-center gap-4 p-4 rounded-lg bg-muted/50">
                        <Sunset className="h-8 w-8 text-orange-500" />
                        <div>
                            <p className="font-semibold">Evening Peak</p>
                            <p className="text-sm text-muted-foreground">
                            Usage also increases between {analysisData.eveningPeak.time} ({analysisData.eveningPeak.usage} L).
                            </p>
                        </div>
                    </div>
                )}
                </>
             ) : (
                <div className="flex items-center justify-center h-24 text-muted-foreground">
                    <Info className="mr-2 h-4 w-4" />
                    No peak usage data available for today.
                </div>
             )}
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
            {analysisLoading ? <Skeleton className="h-24 w-full" /> : analysisData ? (
            <div className='p-4 rounded-lg bg-muted/50'>
              <p className='text-sm text-muted-foreground'>This week vs. Last week</p>
              <div className='flex justify-between items-baseline mt-2'>
                <p className='text-4xl font-bold'>{analysisData.currentWeekTotal} <span className='text-2xl text-muted-foreground'>L</span></p>
                {analysisData.previousWeekTotal > 0 && (
                    <div className={`flex items-center gap-1 text-lg font-semibold ${comparisonChange < 0 ? 'text-green-500' : 'text-red-500'}`}>
                    {comparisonChange < 0 ? <ArrowDown className='h-5 w-5' /> : <ArrowUp className='h-5 w-5' />}
                    <span>{Math.abs(comparisonChange).toFixed(1)}%</span>
                    </div>
                )}
              </div>
              <p className='text-sm text-muted-foreground mt-2'>vs {analysisData.previousWeekTotal} L in the previous period</p>
            </div>
            ) : (
                 <div className="flex items-center justify-center h-24 text-muted-foreground">
                    <Info className="mr-2 h-4 w-4" />
                    No comparison data available.
                </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

    