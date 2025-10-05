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
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';


const settingsFormSchema = z.object({
  dailyGoal: z.coerce.number().min(1, 'Daily goal must be at least 1 liter.'),
  monthlyGoal: z.coerce.number().min(1, 'Monthly goal must be at least 1 liter.'),
  householdSize: z.coerce.number().int().min(1, 'Household must have at least 1 person.'),
  notifications: z.object({
    leakAlerts: z.boolean(),
    goalMilestones: z.boolean(),
  }),
});

type SettingsFormValues = z.infer<typeof settingsFormSchema>;

interface SettingsFormProps {
  settings: UserSettings;
}

export function SettingsForm({ settings }: SettingsFormProps) {
  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsFormSchema),
    defaultValues: {
        dailyGoal: settings.dailyGoal,
        monthlyGoal: settings.monthlyGoal,
        householdSize: settings.householdSize,
        notifications: {
            leakAlerts: settings.notifications.leakAlerts,
            goalMilestones: settings.notifications.goalMilestones,
        }
    },
  });

  function onSubmit(data: SettingsFormValues) {
    toast({
      title: 'Settings Saved!',
      description: 'Your new preferences have been successfully updated.',
    });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <div className="grid md:grid-cols-2 gap-8">
            <FormField
            control={form.control}
            name="dailyGoal"
            render={({ field }) => (
                <FormItem>
                <FormLabel>Daily Goal (Liters)</FormLabel>
                <FormControl>
                    <Input type="number" placeholder="e.g., 250" {...field} />
                </FormControl>
                <FormDescription>
                    Your target for daily water consumption.
                </FormDescription>
                <FormMessage />
                </FormItem>
            )}
            />
            <FormField
            control={form.control}
            name="monthlyGoal"
            render={({ field }) => (
                <FormItem>
                <FormLabel>Monthly Goal (Liters)</FormLabel>
                <FormControl>
                    <Input type="number" placeholder="e.g., 7500" {...field} />
                </FormControl>
                <FormDescription>
                    Your target for monthly water consumption.
                </FormDescription>
                <FormMessage />
                </FormItem>
            )}
            />
            <FormField
            control={form.control}
            name="householdSize"
            render={({ field }) => (
                <FormItem>
                <FormLabel>Household Size</FormLabel>
                <FormControl>
                    <Input type="number" placeholder="e.g., 4" {...field} />
                </FormControl>
                <FormDescription>
                    Number of people living in your home.
                </FormDescription>
                <FormMessage />
                </FormItem>
            )}
            />
        </div>
        
        <Card>
            <CardHeader>
                <CardTitle>Notifications</CardTitle>
                <CardDescription>Manage your alert preferences.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                 <FormField
                    control={form.control}
                    name="notifications.leakAlerts"
                    render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                            <FormLabel className="text-base">Leak Alerts</FormLabel>
                            <FormDescription>
                                Receive critical alerts for potential leaks.
                            </FormDescription>
                        </div>
                        <FormControl>
                            <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            />
                        </FormControl>
                        </FormItem>
                    )}
                />
                 <FormField
                    control={form.control}
                    name="notifications.goalMilestones"
                    render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                            <FormLabel className="text-base">Goal Milestones</FormLabel>
                            <FormDescription>
                                Get notified when you approach your consumption goals.
                            </FormDescription>
                        </div>
                        <FormControl>
                            <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            />
                        </FormControl>
                        </FormItem>
                    )}
                />
            </CardContent>
        </Card>
        <Card>
            <CardHeader>
                <CardTitle>Device Status</CardTitle>
                <CardDescription>Check the status of your smart water meter.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="flex items-center gap-2">
                    <span>Smart Meter Status:</span>
                    <Badge variant={settings.smartMeterStatus === 'Online' ? 'default' : 'destructive'} className={settings.smartMeterStatus === 'Online' ? 'bg-green-500' : ''}>
                        {settings.smartMeterStatus}
                    </Badge>
                </div>
            </CardContent>
        </Card>

        <Button type="submit">Save Changes</Button>
      </form>
    </Form>
  );
}
