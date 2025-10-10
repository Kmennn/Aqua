import { format, sub } from 'date-fns';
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

// --- Simple Event Emitter ---
type EventListener = (data?: any) => void;
const events: Record<string, EventListener[]> = {};

const on = (eventName: string, listener: EventListener) => {
  if (!events[eventName]) {
    events[eventName] = [];
  }
  events[eventName].push(listener);
};

const off = (eventName: string, listener: EventListener) => {
  if (!events[eventName]) {
    return;
  }
  const index = events[eventName].indexOf(listener);
  if (index > -1) {
    events[eventName].splice(index, 1);
  }
};

const emit = (eventName: string, data?: any) => {
  if (!events[eventName]) {
    return;
  }
  events[eventName].forEach(listener => listener(data));
};


// --- User & Settings Data ---
const defaultUserProfile: UserProfile = {
  name: 'Alex Doe',
  email: 'alex.doe@example.com',
  avatarUrl: PlaceHolderImages.find((img) => img.id === 'user-avatar')?.imageUrl || '',
};

let userProfile: UserProfile = { ...defaultUserProfile };

if (typeof window !== 'undefined') {
  const storedProfile = localStorage.getItem('userProfile');
  if (storedProfile) {
    userProfile = JSON.parse(storedProfile);
  }
}


let userSettings: UserSettings = {
  dailyLimit: 250, // Liters
  monthlyLimit: 7500, // Liters
  householdSize: 4,
  notifications: {
    leakAlerts: true,
    limitMilestones: true,
  },
  smartMeterStatus: 'Online',
};

// --- Real-time & Summary Data ---
let todayConsumption = 285.7; // Start with a base value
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
  emit('usageUpdated');
};

if (typeof window !== 'undefined') {
  setInterval(updateUsage, 3000); // Update every 3 seconds
}

// --- Alerts ---
const getAlerts = (): Alert[] => {
    let alerts: Alert[] = [];
    
    if (SIMULATE_LEAK && userSettings.notifications.leakAlerts) {
      alerts.unshift({
        id: 'leak-alert',
        type: 'danger',
        title: 'Potential Leak Detected!',
        description: 'Constant flow detected for over 2 hours.',
        timestamp: 'Just now',
      });
    }

    if (userSettings.notifications.limitMilestones) {
        if (todayConsumption > userSettings.dailyLimit) {
            alerts.unshift({
              id: '1',
              type: 'danger',
              title: 'Daily Water Limit Exceeded',
              timestamp: 'Just now',
            });
        } else if (todayConsumption / userSettings.dailyLimit >= 0.75) {
              alerts.unshift({
                  id: '3',
                  type: 'warning',
                  title: 'Approaching Daily Limit',
                  timestamp: 'Just now',
              });
        }
    }

    if (alerts.length === 0) {
        alerts.push({
            id: '2',
            type: 'info',
            title: 'No critical alerts',
            timestamp: 'As of now',
        });
    }
    
    return alerts;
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
  updateUserProfile: (newProfile: { name: string; email: string }) => {
    userProfile = { ...userProfile, ...newProfile };
    if (typeof window !== 'undefined') {
      localStorage.setItem('userProfile', JSON.stringify(userProfile));
    }
    emit('userProfileUpdated', userProfile);
  },
  getUserSettings: (): UserSettings => userSettings,
  updateUserSettings: (newSettings: UserSettings) => {
    userSettings = newSettings;
    emit('settingsUpdated');
  },
  getRealTimeFlow: (): number => realTimeFlow,
  getTodayConsumption: (): number => todayConsumption,
  getUsageStats: () => ({
    yesterday: 280.5,
    weeklyAverage: 265.8,
    monthlyTotal: 6890.2,
  }),
  getProgressBarData: () => ({
    current: todayConsumption,
    limit: userSettings.dailyLimit,
  }),
  getAlerts: getAlerts,
  getHistoricalData: generateHistoricalData,
  getAiInput: (): PersonalizedWaterConservationTipsInput => ({
    dailyUsage: parseFloat(todayConsumption.toFixed(1)),
    dailyLimit: userSettings.dailyLimit,
    householdSize: userSettings.householdSize,
    peakUsageTime: '7-9 AM',
    leakDetected: SIMULATE_LEAK,
  }),
  on,
  off,
};
