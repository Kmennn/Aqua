import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription
} from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { waterDataService } from '@/lib/data';
import RealTimeFlow from '@/components/app/dashboard/real-time-flow';
import WaterDropletGauge from '@/components/app/dashboard/water-droplet-gauge';
import StatsCards from '@/components/app/dashboard/stats-cards';
import Alerts from '@/components/app/dashboard/alerts';

export default function DashboardPage() {
  const { current, goal } = waterDataService.getProgressBarData();
  const consumption = waterDataService.getTodayConsumption();
  const percentage = Math.min((current / goal) * 100, 100);

  let progressColor = 'bg-primary';
  if (percentage > 80 && percentage <= 100) {
    progressColor = 'bg-yellow-500';
  } else if (percentage > 100) {
    progressColor = 'bg-red-500';
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-8">
      {/* Hero Section */}
      <Card className="lg:col-span-2 relative overflow-hidden bg-gradient-to-br from-primary to-teal-600 text-primary-foreground shadow-lg animate-in fade-in-50 duration-500">
        <CardHeader>
          <CardTitle className="text-2xl">Real-Time Flow</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center py-8">
          <RealTimeFlow />
        </CardContent>
      </Card>
      
      <Card className="lg:col-span-2 flex flex-col justify-between shadow-md animate-in fade-in-50 duration-500 delay-100">
        <CardHeader className="pb-2">
          <CardDescription>Today's Total Consumption</CardDescription>
          <CardTitle className="text-4xl">{consumption.toFixed(1)} L</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-xs text-muted-foreground">
            {percentage.toFixed(0)}% of your {goal} L goal
          </div>
          <Progress value={percentage} className="w-full mt-2" indicatorClassName={progressColor} />
        </CardContent>
      </Card>

      {/* Water Droplet Gauge */}
      <Card className="md:col-span-1 lg:col-span-1 flex flex-col items-center justify-center p-6 shadow-md animate-in fade-in-50 duration-500 delay-150">
        <h3 className="text-lg font-semibold mb-2">Daily Goal</h3>
        <WaterDropletGauge percentage={percentage} />
      </Card>
      
      {/* Stats Grid */}
      <div className="md:col-span-1 lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-8">
        <StatsCards />
      </div>

      {/* Recent Alerts */}
      <Card className="col-span-1 md:col-span-2 lg:col-span-4 shadow-md animate-in fade-in-50 duration-500 delay-300">
        <CardHeader>
          <CardTitle>Recent Alerts</CardTitle>
          <CardDescription>
            Notifications about your water usage.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Alerts />
        </CardContent>
      </Card>
    </div>
  );
}
