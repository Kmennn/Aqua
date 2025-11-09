
import { format, sub, startOfYesterday, startOfWeek, startOfMonth, eachDayOfInterval, getMonth, getYear, endOfWeek, parseISO, isValid, eachMonthOfInterval, endOfMonth, subDays } from 'date-fns';
import { ref, get, Database } from 'firebase/database';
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
        description: 'Constant flow detected for over an hour.',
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


// --- Historical Data Generation from Firebase ---
type FlowLog = { [hour: string]: { TotalVolume?: number } }; // e.g. { "00": {TotalVolume: 10.5}, "01": {TotalVolume: 12.3}, ... }
type DailyLog = { 
  [date: string]: { TotalVolume?: number } & FlowLog 
}; // e.g. { "2024-07-28": { "TotalVolume": 150, "00": ... } }


const getHistoricalData = async (
  period: 'Day' | 'Week' | 'Month',
  db: Database
): Promise<HistoricalData[]> => {
  const flowLogsRef = ref(db, 'FlowLogs');
  const snapshot = await get(flowLogsRef);
  if (!snapshot.exists()) {
    console.log("No 'FlowLogs' data found in database.");
    return [];
  }
  const allLogs: DailyLog = snapshot.val();
  const data: HistoricalData[] = [];
  const now = new Date();

  switch (period) {
    case 'Day':
      const debugPath = 'FlowLogs/2025-11-09';
      const debugRef = ref(db, debugPath);
      const debugSnapshot = await get(debugRef);
      if (debugSnapshot.exists() && debugSnapshot.val() !== null) {
          console.log(`Data for ${debugPath}:`, debugSnapshot.val());
      } else {
          console.log(`No data found at ${debugPath}. Fetching fallback.`);
          const fallbackRef = ref(db, 'FlowSensor/TotalVolume');
          const fallbackSnapshot = await get(fallbackRef);
          if(fallbackSnapshot.exists()){
            console.log('Fallback data at FlowSensor/TotalVolume:', fallbackSnapshot.val());
          } else {
            console.log('Fallback path FlowSensor/TotalVolume also empty.');
          }
      }

      const todayStr = format(now, 'yyyy-MM-dd');
      const todayLog = allLogs[todayStr];

      if (!todayLog) {
        console.log(`No data for today (${todayStr})`);
        return [];
      }
      
      console.log("Verifying chart data source for today:", todayLog);

      for (let i = 0; i < 24; i++) {
        const hour = i.toString().padStart(2, '0');
        const hourData = todayLog[hour];
        const usage = (hourData && typeof hourData.TotalVolume === 'number') ? hourData.TotalVolume : 0;
        
        data.push({
          name: `${hour}:00`,
          usage: parseFloat(usage.toFixed(1)),
        });
      }
      return data;
      
    case 'Week':
      const startOfCurrentWeek = startOfWeek(now, { weekStartsOn: 1 });
      const daysOfWeek = eachDayOfInterval({
        start: startOfCurrentWeek,
        end: endOfWeek(now, { weekStartsOn: 1 }),
      });

      for (const day of daysOfWeek) {
        const dateString = format(day, 'yyyy-MM-dd');
        const dayLog = allLogs[dateString];
        const dailyTotal = dayLog && typeof dayLog.TotalVolume === 'number' ? dayLog.TotalVolume : 0;
        data.push({
          name: format(day, 'EEE'),
          usage: parseFloat(dailyTotal.toFixed(1)), 
        });
      }
      return data;

    case 'Month':
      const months = eachMonthOfInterval({
        start: sub(now, { months: 11 }),
        end: now,
      });

      return months.map(monthStart => {
        const month = getMonth(monthStart);
        const year = getYear(monthStart);
        let monthTotal = 0;

        for (const dateStr in allLogs) {
          const logDate = parseISO(dateStr);
          if (isValid(logDate) && getYear(logDate) === year && getMonth(logDate) === month) {
            const dayLog = allLogs[dateStr];
            if (dayLog && typeof dayLog.TotalVolume === 'number') {
              monthTotal += dayLog.TotalVolume;
            }
          }
        }
        return {
          name: format(monthStart, 'MMM'),
          usage: parseFloat(monthTotal.toFixed(1)),
        };
      });
  }
};

const getRealHistoricalStats = async (db: Database) => {
    const flowLogsRef = ref(db, 'FlowLogs');
    const snapshot = await get(flowLogsRef);
    if (!snapshot.exists()) {
       return { yesterday: 0, weeklyAverage: 0, monthlyTotal: 0 };
    }
    const allLogs: DailyLog = snapshot.val();
    
    // Yesterday's usage
    const yesterdayStr = format(subDays(new Date(), 1), 'yyyy-MM-dd');
    const yesterdayLog = allLogs[yesterdayStr];
    const yesterdayUsage = (yesterdayLog && typeof yesterdayLog.TotalVolume === 'number') ? yesterdayLog.TotalVolume : 0;
    
    // Weekly Average
    let weeklyTotal = 0;
    let daysWithDataInWeek = 0;
    for (let i = 1; i <= 7; i++) {
        const day = subDays(new Date(), i);
        const dateString = format(day, 'yyyy-MM-dd');
        const dayLog = allLogs[dateString];
        if (dayLog && typeof dayLog.TotalVolume === 'number') {
            weeklyTotal += dayLog.TotalVolume;
            daysWithDataInWeek++;
        }
    }
    const weeklyAverage = daysWithDataInWeek > 0 ? weeklyTotal / daysWithDataInWeek : 0;

    // Monthly Total
    const currentMonthPrefix = format(new Date(), 'yyyy-MM');
    let monthlyTotal = 0;
    for (const dateStr in allLogs) {
        if (dateStr.startsWith(currentMonthPrefix)) {
            const dayLog = allLogs[dateStr];
            if (dayLog && typeof dayLog.TotalVolume === 'number') {
                monthlyTotal += dayLog.TotalVolume;
            }
        }
    }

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
  getHistoricalData: getHistoricalData,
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
