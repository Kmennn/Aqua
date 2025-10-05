
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/hooks/use-toast';
import type { UserSettings } from '@/lib/types';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { waterDataService } from '@/lib/data';

const settingsFormSchema = z.object({
  dailyLimit: z.coerce
    .number()
    .min(1, 'Daily limit must be at least 1 liter.'),
  monthlyLimit: z.coerce
    .number()
    .min(1, 'Monthly limit must be at least 1 liter.'),
  householdSize: z.coerce
    .number()
    .int()
    .min(1, 'Household must have at least 1 person.'),
  leakDetectionAlerts: z.boolean(),
  limitNotifications: z.boolean(),
});

type SettingsFormValues = z.infer<typeof settingsFormSchema>;

interface SettingsFormProps {
  settings: UserSettings;
}

export function SettingsForm({ settings }: SettingsFormProps) {
  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsFormSchema),
    defaultValues: {
      dailyLimit: settings.dailyLimit,
      monthlyLimit: settings.monthlyLimit,
      householdSize: settings.householdSize,
      leakDetectionAlerts: settings.notifications.leakAlerts,
      limitNotifications: settings.notifications.limitMilestones,
    },
  });

  function onSubmit(data: SettingsFormValues) {
    waterDataService.updateUserSettings({
        dailyLimit: data.dailyLimit,
        monthlyLimit: data.monthlyLimit,
        householdSize: data.householdSize,
        notifications: {
            leakAlerts: data.leakDetectionAlerts,
            limitMilestones: data.limitNotifications
        },
        smartMeterStatus: settings.smartMeterStatus
    });
    toast({
      title: 'Settings Saved!',
      description: 'Your new preferences have been successfully updated.',
    });
    console.log(data);
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <Card>
          <CardHeader>
            <CardTitle>Consumption Limits</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-8">
              <FormField
                control={form.control}
                name="dailyLimit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Daily Limit (Liters)</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="e.g., 250" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="monthlyLimit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Monthly Limit (Liters)</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="e.g., 7500" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Household Details</CardTitle>
          </CardHeader>
          <CardContent>
             <FormField
                control={form.control}
                name="householdSize"
                render={({ field }) => (
                  <FormItem className='max-w-xs'>
                    <FormLabel>Number of People in Household</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="e.g., 4" {...field} />
                    </FormControl>
                    <FormDescription>
                      This helps us calculate per-capita consumption for more accurate insights.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="leakDetectionAlerts"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <FormLabel className='font-normal'>
                    Enable Leak Detection Alerts
                  </FormLabel>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="limitNotifications"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <FormLabel className='font-normal'>
                    Notify at 75% and 100% of Daily Limit
                  </FormLabel>
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit">Save Changes</Button>
        </div>
      </form>
    </Form>
  );
}
