import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Download, Sunrise, Sunset } from 'lucide-react';
import { HistoricalChart } from '@/components/app/analytics/historical-chart';

export default function AnalyticsPage() {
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
        <CardHeader>
          <CardTitle>Historical Usage</CardTitle>
          <CardDescription>
            Visualize your water consumption over different time frames.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <HistoricalChart />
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
              Compare your usage to previous periods. (Coming Soon)
            </CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-center h-full text-muted-foreground">
            <p>Feature under development.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
