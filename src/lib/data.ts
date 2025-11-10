import { type Alert, type UserProfile, type UserSettings } from '@/lib/types';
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


const defaultUserSettings: UserSettings = {
  dailyLimit: 250, // Liters
  monthlyLimit: 7500, // Liters
  householdSize: 4,
  notifications: {
    leakAlerts: true,
    limitMilestones: true,
  },
  smartMeterStatus: 'Online',
};

let userSettings: UserSettings = { ...defaultUserSettings };

if (typeof window !== 'undefined') {
    const storedSettings = localStorage.getItem('userSettings');
    if (storedSettings) {
        userSettings = JSON.parse(storedSettings);
    }
}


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
    if (typeof window !== 'undefined') {
      localStorage.setItem('userSettings', JSON.stringify(userSettings));
    }
    emit('settingsUpdated');
  },
  getAlerts: getAlerts,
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
