'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { waterDataService } from '@/lib/data';

export function LoginForm() {
  const router = useRouter();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('sign-in');

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const isSignIn = activeTab === 'sign-in';

    if (!isSignIn) {
      const formData = new FormData(event.currentTarget);
      const name = formData.get('name') as string;
      const email = formData.get('email-signup') as string;
      waterDataService.updateUserProfile({ name, email });
    }

    toast({
      title: isSignIn ? 'Sign In Successful' : 'Account Created',
      description: isSignIn
        ? "Welcome back! Redirecting to your dashboard..."
        : "Your account has been created. Welcome to AquaHome!",
    });

    // Use window.location to force a full refresh, ensuring localStorage is read
    window.location.href = '/dashboard';
  };

  return (
    <div className="relative z-10 w-full max-w-md">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="sign-in">Sign In</TabsTrigger>
          <TabsTrigger value="create-account">Create Account</TabsTrigger>
        </TabsList>
        <Card className="bg-white/10 backdrop-blur-lg border-white/20 text-white">
          <form onSubmit={handleSubmit}>
            <TabsContent value="sign-in">
              <CardHeader>
                <CardTitle>Sign In</CardTitle>
                <CardDescription className="text-white/70">
                  Enter your credentials to access your dashboard.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email-signin">Email</Label>
                  <Input suppressHydrationWarning id="email-signin" type="email" placeholder="alex.doe@example.com" required className="bg-white/20 placeholder:text-white/50 border-white/30"/>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password-signin">Password</Label>
                  <Input suppressHydrationWarning id="password-signin" type="password" required className="bg-white/20 placeholder:text-white/50 border-white/30" />
                </div>
              </CardContent>
              <CardFooter>
                <Button type="submit" className="w-full bg-primary hover:bg-primary/90">Sign In</Button>
              </CardFooter>
            </TabsContent>
            <TabsContent value="create-account">
              <CardHeader>
                <CardTitle>Create Account</CardTitle>
                <CardDescription className="text-white/70">
                  Join AquaHome to start saving water today.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Name</Label>
                  <Input suppressHydrationWarning name="name" id="name" placeholder="Alex Doe" required className="bg-white/20 placeholder:text-white/50 border-white/30"/>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email-signup">Email</Label>
                  <Input suppressHydrationWarning name="email-signup" id="email-signup" type="email" placeholder="alex.doe@example.com" required className="bg-white/20 placeholder:text-white/50 border-white/30"/>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password-signup">Password</Label>
                  <Input suppressHydrationWarning name="password-signup" id="password-signup" type="password" required className="bg-white/20 placeholder:text-white/50 border-white/30"/>
                </div>
              </CardContent>
              <CardFooter>
                <Button type="submit" className="w-full bg-primary hover:bg-primary/90">Create Account</Button>
              </CardFooter>
            </TabsContent>
          </form>
        </Card>
      </Tabs>
    </div>
  );
}
