'use client';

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

  return (
    <div className="mx-auto grid w-full max-w-4xl gap-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Manage your account settings, limits, and notification preferences.
        </p>
      </div>

      <SettingsForm settings={settings} />
    </div>
  );
}
