export type Alert = {
  id: string;
  type: 'info' | 'warning' | 'danger';
  title: string;
  timestamp: string;
  description?: string;
};

export type UserSettings = {
  dailyGoal: number;
  monthlyGoal: number;
  householdSize: number;
  notifications: {
    leakAlerts: boolean;
    goalMilestones: boolean;
  };
  smartMeterStatus: 'Online' | 'Offline' | 'Error';
};

export type UserProfile = {
  name: string;
  email: string;
  avatarUrl: string;
};

export type HistoricalData = {
  name: string;
  usage: number;
};
