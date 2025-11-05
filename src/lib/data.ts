import { format, sub, startOfYesterday, startOfWeek, startOfMonth } from 'date-fns';
import {
  type Alert,
  type HistoricalData,
  type UserProfile,
  type UserSettings,
} from '@/lib/types';
import { type PersonalizedWaterConservationTipsInput } from '@/ai/flows/personalized-water-conservation-tips';
import { PlaceHolderImages } from './placeholder-images';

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

// --- Alerts ---
const getAlerts = (todayConsumption: number, isLeak: boolean): Alert[] => {
    let alerts: Alert[] = [];
    
    if (isLeak && userSettings.notifications.leakAlerts) {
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

// --- Historical Data Persistence (localStorage) ---
type DailyRecord = { date: string; usage: number };

const getDailyRecords = (): DailyRecord[] => {
  if (typeof window === 'undefined') return [];
  const storedData = localStorage.getItem('dailyWaterUsage');
  return storedData ? JSON.parse(storedData) : [];
};

const saveDailyRecord = (date: Date, usage: number) => {
  if (typeof window === 'undefined') return;
  const records = getDailyRecords();
  const dateString = format(date, 'yyyy-MM-dd');
  const existingRecordIndex = records.findIndex(rec => rec.date === dateString);

  if (existingRecordIndex > -1) {
    records[existingRecordIndex].usage = usage;
  } else {
    records.push({ date: dateString, usage });
  }

  // Keep only the last 35 days of data
  records.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const recentRecords = records.slice(0, 35);
  
  localStorage.setItem('dailyWaterUsage', JSON.stringify(recentRecords));
};


// --- Historical Data Generation ---
const generateHistoricalData = (
  period: 'Day' | 'Week' | 'Month'
): HistoricalData[] => {
  const data: HistoricalData[] = [];
  const now = new Date();

  const baseHourlyUsage = [
    2, 2, 2, 3, 4, 15, 25, 20, 18, 10, 8, 7, 
    6, 7, 8, 10, 15, 22, 28, 25, 20, 10, 5, 3
  ];

  switch (period) {
    case 'Day':
       for (let i = 0; i < 24; i++) {
        data.push({
          name: `${i}:00`,
          usage: baseHourlyUsage[i] + parseFloat((Math.random() * 2 - 1).toFixed(1)),
        });
      }
      return data;
    case 'Week':
      for (let i = 6; i >= 0; i--) {
        const date = sub(now, { days: i });
        const dayOfWeek = date.getDay(); // 0=Sun, 6=Sat
        const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
        const baseDailyUsage = isWeekend ? 240 : 220;
        const usage = baseDailyUsage + (Math.random() * 20 - 10);
        data.push({
          name: format(date, 'EEE'),
          usage: parseFloat(usage.toFixed(1)),
        });
      }
      return data;
    case 'Month':
       for (let i = 11; i >= 0; i--) {
        const date = sub(now, { months: i });
        const monthBaseUsage = 6800;
        const usage = monthBaseUsage + (Math.random() * 1000 - 500);
        data.push({
          name: format(date, 'MMM'),
          usage: parseFloat(usage.toFixed(1)),
        });
      }
      return data;
  }
};

const getRealHistoricalStats = () => {
    const records = getDailyRecords();
    if (records.length === 0) {
        return { yesterday: 0, weeklyAverage: 0, monthlyTotal: 0 };
    }

    const yesterday = startOfYesterday();
    const yesterdayRecord = records.find(r => r.date === format(yesterday, 'yyyy-MM-dd'));
    const yesterdayUsage = yesterdayRecord ? yesterdayRecord.usage : 0;

    const startOfThisWeek = startOfWeek(new Date(), { weekStartsOn: 1 });
    const thisWeekRecords = records.filter(r => new Date(r.date) >= startOfThisWeek);
    const weeklyTotal = thisWeekRecords.reduce((acc, r) => acc + r.usage, 0);
    const weeklyAverage = thisWeekRecords.length > 0 ? weeklyTotal / thisWeekRecords.length : 0;

    const startOfThisMonth = startOfMonth(new Date());
    const thisMonthRecords = records.filter(r => new Date(r.date) >= startOfThisMonth);
    const monthlyTotal = thisMonthRecords.reduce((acc, r) => acc + r.usage, 0);

    return {
        yesterday: yesterdayUsage,
        weeklyAverage: weeklyAverage,
        monthlyTotal: monthlyTotal,
    };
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
  getAlerts: getAlerts,
  getHistoricalData: generateHistoricalData,
  saveDailyRecord: saveDailyRecord,
  getRealHistoricalStats: getRealHistoricalStats,
  getAiInput: (consumption: number, isLeak: boolean): PersonalizedWaterConservationTipsInput => ({
    dailyUsage: parseFloat(consumption.toFixed(1)),
    dailyLimit: userSettings.dailyLimit,
    householdSize: userSettings.householdSize,
    peakUsageTime: '7-9 AM', // This is still static for now
    leakDetected: isLeak,
  }),
  on,
  off,
};
