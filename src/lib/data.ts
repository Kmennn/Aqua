import { add, format, sub } from 'date-fns';
import {
  type Alert,
  type HistoricalData,
  type UserProfile,
  type UserSettings,
} from '@/lib/types';
import { type PersonalizedWaterConservationTipsInput } from '@/ai/flows/personalized-water-conservation-tips';
import { PlaceHolderImages } from './placeholder-images';

// --- Data Simulation Configuration ---
export const SIMULATE_LEAK = false; // Set to true to test leak detection UI

// --- User & Settings Data ---
const userProfile: UserProfile = {
  name: 'Alex Doe',
  email: 'alex.doe@example.com',
  avatarUrl: PlaceHolderImages.find((img) => img.id === 'user-avatar')?.imageUrl || '',
};

const userSettings: UserSettings = {
  dailyGoal: 250, // Liters
  monthlyGoal: 7500, // Liters
  householdSize: 4,
  notifications: {
    leakAlerts: true,
    goalMilestones: true,
  },
  smartMeterStatus: 'Online',
};

// --- Real-time & Summary Data ---
let todayConsumption = 125.7; // Start with a base value
let realTimeFlow = 1.2; // Base flow rate

const updateUsage = () => {
  // Simulate continuous usage
  const randomIncrement = Math.random() * 0.1;
  todayConsumption += randomIncrement;
  // Simulate fluctuating flow
  realTimeFlow = 1.2 + (Math.random() - 0.5) * 0.5;
  if (SIMULATE_LEAK) {
    todayConsumption += 0.5; // Simulate faster consumption due to leak
    realTimeFlow += 2.0; // Simulate higher constant flow due to leak
  }
};

if (typeof window !== 'undefined') {
  setInterval(updateUsage, 3000); // Update every 3 seconds
}

// --- Alerts ---
const alerts: Alert[] = [
  {
    id: '1',
    type: 'info',
    title: 'Usage is 15% lower than yesterday. Great job!',
    timestamp: format(sub(new Date(), { hours: 2 }), 'p'),
  },
  {
    id: '2',
    type: 'warning',
    title: 'You have reached 80% of your daily goal.',
    timestamp: format(sub(new Date(), { hours: 1 }), 'p'),
  },
];

if (todayConsumption > userSettings.dailyGoal) {
  alerts.unshift({
    id: '3',
    type: 'danger',
    title: 'Daily water limit exceeded!',
    timestamp: format(new Date(), 'p'),
  });
}

if (SIMULATE_LEAK) {
  alerts.unshift({
    id: 'leak-alert',
    type: 'danger',
    title: 'Potential Leak Detected! Constant flow detected for over 2 hours.',
    timestamp: format(new Date(), 'p'),
  });
}

// --- Historical Data Generation ---
const generateHistoricalData = (
  period: 'Day' | 'Week' | 'Month'
): HistoricalData[] => {
  const data: HistoricalData[] = [];
  const now = new Date();

  switch (period) {
    case 'Day':
      for (let i = 23; i >= 0; i--) {
        const usage =
          i >= 6 && i <= 9 // Morning peak
            ? 15 + Math.random() * 10
            : i >= 18 && i <= 21 // Evening peak
            ? 12 + Math.random() * 8
            : 2 + Math.random() * 3;
        data.push({
          name: `${i}:00`,
          usage: parseFloat(usage.toFixed(1)),
        });
      }
      return data.reverse();
    case 'Week':
      for (let i = 6; i >= 0; i--) {
        const date = sub(now, { days: i });
        const usage =
          date.getDay() === 0 || date.getDay() === 6 // Weekend
            ? 300 + Math.random() * 50
            : 220 + Math.random() * 40;
        data.push({
          name: format(date, 'EEE'),
          usage: parseFloat(usage.toFixed(1)),
        });
      }
      return data;
    case 'Month':
      for (let i = 11; i >= 0; i--) {
        const date = sub(now, { months: i });
        const usage = 7000 + Math.random() * 1500;
        data.push({
          name: format(date, 'MMM'),
          usage: parseFloat(usage.toFixed(1)),
        });
      }
      return data;
  }
};

// --- Data Service Exports ---
export const waterDataService = {
  getUserProfile: (): UserProfile => userProfile,
  getUserSettings: (): UserSettings => userSettings,
  getRealTimeFlow: (): number => realTimeFlow,
  getTodayConsumption: (): number => todayConsumption,
  getUsageStats: () => ({
    yesterday: 280.5,
    weeklyAverage: 265.8,
    monthlyTotal: 6890.2,
  }),
  getProgressBarData: () => ({
    current: todayConsumption,
    goal: userSettings.dailyGoal,
  }),
  getAlerts: (): Alert[] => alerts,
  getHistoricalData: generateHistoricalData,
  getAiInput: (): PersonalizedWaterConservationTipsInput => ({
    dailyUsage: parseFloat(todayConsumption.toFixed(1)),
    dailyGoal: userSettings.dailyGoal,
    householdSize: userSettings.householdSize,
    peakUsageTime: '7-9 AM',
    leakDetected: SIMULATE_LEAK,
  }),
};
