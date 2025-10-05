import { SettingsForm } from '@/components/app/settings/settings-form';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { waterDataService } from '@/lib/data';

export default function SettingsPage() {
  const settings = waterDataService.getUserSettings();
  const user = waterDataService.getUserProfile();

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6">
      <h1 className="text-3xl font-semibold">Settings</h1>

      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Usage Goals & Household</CardTitle>
            <CardDescription>
              Set your consumption targets and household information.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SettingsForm settings={settings} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
