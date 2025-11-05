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

interface RecentAlertsCardProps {
    consumption: number;
    limit: number;
    isLeak: boolean;
}

export default function RecentAlertsCard({ consumption, limit, isLeak }: RecentAlertsCardProps) {
  const alerts = waterDataService.getAlerts(consumption, isLeak);
  
  const descriptionMap = {
    info: (alert: AlertType) => `Keep up the great work on conserving water!`,
    warning: (alert: AlertType) => `You've used ${consumption.toFixed(1)}L, which is near your limit of ${limit}L.`,
    danger: (alert: AlertType) => `You've used ${consumption.toFixed(1)}L, which is over your limit of ${limit}L.`,
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Alerts</CardTitle>
      </CardHeader>
      <CardContent>
        {alerts.length === 0 || (alerts.length === 1 && alerts[0].type === 'info') ? (
          <p className="text-sm text-muted-foreground">No new alerts.</p>
        ) : (
          <div className="space-y-4">
            {alerts.filter(a => a.type !== 'info').slice(0, 2).map((alert) => (
              <div key={alert.id} className="flex items-start gap-4">
                <div className="mt-1">{iconMap[alert.type]}</div>
                <div>
                  <p className="font-semibold">{alert.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {alert.description || descriptionMap[alert.type](alert)}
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
