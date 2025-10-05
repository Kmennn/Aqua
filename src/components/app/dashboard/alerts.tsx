import { AlertTriangle, CheckCircle, Info } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { waterDataService } from '@/lib/data';
import type { Alert as AlertType } from '@/lib/types';

const iconMap = {
  info: <Info className="h-4 w-4" />,
  warning: <AlertTriangle className="h-4 w-4" />,
  danger: <AlertTriangle className="h-4 w-4" />,
};

const variantMap = {
  info: 'default',
  warning: 'default',
  danger: 'destructive',
} as const;


export default function Alerts() {
  const alerts = waterDataService.getAlerts();

  if (alerts.length === 0) {
    return <p className="text-sm text-muted-foreground">No new alerts.</p>
  }

  return (
    <div className="space-y-4">
      {alerts.map((alert: AlertType) => (
        <Alert key={alert.id} variant={variantMap[alert.type]}>
          {iconMap[alert.type]}
          <AlertTitle className="flex justify-between items-center">
            <span>{alert.title}</span>
            <span className="text-xs font-normal text-muted-foreground">{alert.timestamp}</span>
          </AlertTitle>
        </Alert>
      ))}
    </div>
  );
}
