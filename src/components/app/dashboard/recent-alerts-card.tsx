import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { waterDataService } from '@/lib/data';
import type { Alert as AlertType } from '@/lib/types';
import { AlertCircle, Info, XCircle } from 'lucide-react';

const iconMap = {
  info: <Info className="h-5 w-5 text-blue-500" />,
  warning: <AlertCircle className="h-5 w-5 text-yellow-500" />,
  danger: <XCircle className="h-5 w-5 text-red-500" />,
};

const descriptionMap = {
    info: (alert: AlertType) => `Keep up the great work on conserving water!`,
    warning: (alert: AlertType) => `You've used ${waterDataService.getTodayConsumption().toFixed(1)}L, which is near your limit of ${waterDataService.getUserSettings().dailyLimit}L.`,
    danger: (alert: AlertType) => `You've used ${waterDataService.getTodayConsumption().toFixed(1)}L, which is over your limit of ${waterDataService.getUserSettings().dailyLimit}L.`,
}


export default function RecentAlertsCard() {
  const alerts = waterDataService.getAlerts();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Alerts</CardTitle>
      </CardHeader>
      <CardContent>
        {alerts.length === 0 ? (
          <p className="text-sm text-muted-foreground">No new alerts.</p>
        ) : (
          <div className="space-y-4">
            {alerts.slice(0, 2).map((alert) => (
              <div key={alert.id} className="flex items-start gap-4">
                <div className="mt-1">{iconMap[alert.type]}</div>
                <div>
                  <p className="font-semibold">{alert.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {descriptionMap[alert.type](alert)}
                  </p>
                  <p className="text-xs text-muted-foreground/70 mt-1">
                    {alert.timestamp}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
