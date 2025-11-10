
'use server';
/**
 * @fileOverview A data processing agent for historical water usage.
 *
 * - getHistoricalWaterData - A flow that fetches and processes historical water data.
 * - getWaterUsageStats - A flow that calculates key statistics.
 * - getUsageAnalysis - A flow that analyzes peak usage and weekly comparison data.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, get } from 'firebase/database';
import { firebaseConfig } from '@/firebase/config';
import { format, subDays, eachDayOfInterval, getYear, startOfDay, endOfDay, isWithinInterval, parseISO } from 'date-fns';

// Initialize Firebase for the flow
const firebaseApp = initializeApp(firebaseConfig, 'historical-data-flow');
const db = getDatabase(firebaseApp);

const getLocalTime = (tz = "Asia/Kolkata") => new Date(new Date().toLocaleString("en-US", { timeZone: tz }));

// --- Type Definitions ---
const PeriodSchema = z.enum(['Day', 'Week', 'Month']);
export type Period = z.infer<typeof PeriodSchema>;

const HistoricalDataSchema = z.object({
  name: z.string(),
  usage: z.number(),
});
export type HistoricalData = z.infer<typeof HistoricalDataSchema>;

const GetHistoricalWaterDataInput = z.object({
  period: PeriodSchema,
});

const WaterUsageStatsSchema = z.object({
    today: z.number().nullable(),
    yesterday: z.number().nullable(),
    weeklyAverage: z.number().nullable(),
    monthlyTotal: z.number().nullable(),
});
export type WaterUsageStats = z.infer<typeof WaterUsageStatsSchema>;

const PeakUsageSchema = z.object({
  time: z.string(),
  usage: z.number(),
});

const UsageAnalysisSchema = z.object({
    morningPeak: PeakUsageSchema.nullable(),
    eveningPeak: PeakUsageSchema.nullable(),
    currentWeekTotal: z.number(),
    previousWeekTotal: z.number(),
});
export type UsageAnalysis = z.infer<typeof UsageAnalysisSchema>;


// --- Main Exported Functions ---

export const getHistoricalWaterData = ai.defineFlow(
  {
    name: 'getHistoricalWaterData',
    inputSchema: GetHistoricalWaterDataInput,
    outputSchema: z.array(HistoricalDataSchema),
  },
  async ({ period }) => {
    const snapshot = await get(ref(db, 'FlowLogs'));
    if (!snapshot.exists()) {
      return [];
    }
    const allLogs: Record<string, any> = snapshot.val();
    const now = getLocalTime();

    switch (period) {
      case 'Day':
        return getDailyData(allLogs, now);
      case 'Week':
        return getWeeklyData(allLogs, now);
      case 'Month':
        return getMonthlyData(allLogs, now);
      default:
        return [];
    }
  }
);

export const getWaterUsageStats = ai.defineFlow(
    {
        name: 'getWaterUsageStats',
        outputSchema: WaterUsageStatsSchema,
    },
    async () => {
        const snapshot = await get(ref(db, 'FlowLogs'));
        if (!snapshot.exists()) {
            return { today: null, yesterday: null, weeklyAverage: null, monthlyTotal: null };
        }
        const allLogs: Record<string, any> = snapshot.val();
        const now = getLocalTime();

        // Today's Usage
        const todayKey = format(now, 'yyyy-MM-dd');
        const todayLastVolume = getLastVolumeForDay(allLogs[todayKey]);
        
        // Yesterday's Usage
        const yesterdayKey = format(subDays(now, 1), 'yyyy-MM-dd');
        const dayBeforeYesterdayKey = format(subDays(now, 2), 'yyyy-MM-dd');
        const yesterdayLastVolume = getLastVolumeForDay(allLogs[yesterdayKey]);
        const dayBeforeYesterdayLastVolume = getLastVolumeForDay(allLogs[dayBeforeYesterdayKey]);

        let yesterdayUsage = null;
        if (yesterdayLastVolume !== null && dayBeforeYesterdayLastVolume !== null) {
            yesterdayUsage = yesterdayLastVolume - dayBeforeYesterdayLastVolume;
        }

        // Weekly Average
        let weeklyTotal = 0;
        let daysWithData = 0;
        for (let i = 0; i < 7; i++) {
            const day = subDays(now, i);
            const dayKey = format(day, 'yyyy-MM-dd');
            const prevDayKey = format(subDays(day, 1), 'yyyy-MM-dd');
            
            const dayLastVol = getLastVolumeForDay(allLogs[dayKey]);
            const prevDayLastVol = getLastVolumeForDay(allLogs[prevDayKey]);

            if (dayLastVol !== null && prevDayLastVol !== null) {
                const dailyUsage = dayLastVol - prevDayLastVol;
                if (dailyUsage >= 0) {
                   weeklyTotal += dailyUsage;
                   daysWithData++;
                }
            }
        }
        const weeklyAverage = daysWithData > 0 ? weeklyTotal / daysWithData : null;
        
        // Monthly Total
        let monthlyTotal = 0;
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        
        const dateKeys = Object.keys(allLogs).sort();
        for (const dayKey of dateKeys) {
            const date = parseISO(dayKey);
            if (date.getFullYear() === currentYear && date.getMonth() === currentMonth) {
                const prevDayKey = format(subDays(date, 1), 'yyyy-MM-dd');
                const dayLastVol = getLastVolumeForDay(allLogs[dayKey]);
                const prevDayLastVol = getLastVolumeForDay(allLogs[prevDayKey]);

                 if (dayLastVol !== null && prevDayLastVol !== null) {
                    const dailyUsage = dayLastVol - prevDayLastVol;
                    if(dailyUsage >= 0) {
                        monthlyTotal += dailyUsage;
                    }
                }
            }
        }
        
        return {
            today: todayLastVolume !== null ? parseFloat(todayLastVolume.toFixed(1)) : null,
            yesterday: yesterdayUsage !== null ? parseFloat(yesterdayUsage.toFixed(1)) : null,
            weeklyAverage: weeklyAverage !== null ? parseFloat(weeklyAverage.toFixed(1)) : null,
            monthlyTotal: monthlyTotal > 0 ? parseFloat(monthlyTotal.toFixed(1)) : null,
        };
    }
);

export const getUsageAnalysis = ai.defineFlow(
    {
        name: 'getUsageAnalysis',
        outputSchema: UsageAnalysisSchema
    },
    async () => {
        const snapshot = await get(ref(db, 'FlowLogs'));
        if (!snapshot.exists()) {
            return { morningPeak: null, eveningPeak: null, currentWeekTotal: 0, previousWeekTotal: 0 };
        }

        const allLogs: Record<string, any> = snapshot.val();
        const now = getLocalTime();

        // Peak Usage
        const todayStr = format(now, 'yyyy-MM-dd');
        const hourlyUsage = getHourlyUsageForDay(allLogs[todayStr]);
        
        const morningPeak = findPeak(hourlyUsage, 6, 12);
        const eveningPeak = findPeak(hourlyUsage, 17, 21);

        // Comparison
        const currentWeekTotal = getWeekTotal(allLogs, now, 0);
        const previousWeekTotal = getWeekTotal(allLogs, now, 7);

        return {
            morningPeak,
            eveningPeak,
            currentWeekTotal: parseFloat(currentWeekTotal.toFixed(1)),
            previousWeekTotal: parseFloat(previousWeekTotal.toFixed(1)),
        };
    }
);


// --- Helper Functions ---
function getLastVolumeForDay(dayLog: Record<string, any>): number | null {
    if (!dayLog || typeof dayLog !== 'object') return null;

    const timeRegex = /^\d{2}-\d{2}-\d{2}$/;
    const sortedTimes = Object.keys(dayLog).filter(t => timeRegex.test(t)).sort((a,b) => b.localeCompare(a)); // sort descending
    
    if (sortedTimes.length === 0) return null;

    const lastReading = dayLog[sortedTimes[0]];
    if (lastReading && typeof lastReading.TotalVolume === 'number') {
        return lastReading.TotalVolume;
    }

    return null;
}

function calculateTotalDayUsage(dayLog: Record<string, any>): number {
    if (!dayLog || typeof dayLog !== 'object') return 0;
    
    const timeRegex = /^\d{2}-\d{2}-\d{2}$/;
    const sortedTimes = Object.keys(dayLog).filter(t => timeRegex.test(t)).sort();

    if (sortedTimes.length < 2) return 0;

    let firstVolume: number | null = null;
    let lastVolume: number | null = null;

    // Find the first valid TotalVolume
    for(const time of sortedTimes) {
        if(dayLog[time] && typeof dayLog[time].TotalVolume === 'number') {
            firstVolume = dayLog[time].TotalVolume;
            break;
        }
    }
    
    // Find the last valid TotalVolume
    for(let i = sortedTimes.length - 1; i >= 0; i--) {
        const time = sortedTimes[i];
         if(dayLog[time] && typeof dayLog[time].TotalVolume === 'number') {
            lastVolume = dayLog[time].TotalVolume;
            break;
        }
    }
    
    if (firstVolume === null || lastVolume === null) return 0;

    const totalUsage = lastVolume - firstVolume;
    return totalUsage > 0 ? totalUsage : 0;
}


function getDailyData(allLogs: Record<string, any>, now: Date): HistoricalData[] {
  const todayStr = format(now, 'yyyy-MM-dd');
  const todayLog = allLogs[todayStr];
  if (!todayLog || typeof todayLog !== 'object') {
    return [];
  }

  const data: HistoricalData[] = [];
  const timeRegex = /^\d{2}-\d{2}-\d{2}$/;
  
  const sortedTimes = Object.keys(todayLog).filter(t => timeRegex.test(t)).sort();
  
  let lastVolume: number | null = null;
  // Find the first valid reading to establish a baseline
  for (const timeKey of sortedTimes) {
      if (todayLog[timeKey] && typeof todayLog[timeKey].TotalVolume === 'number') {
          lastVolume = todayLog[timeKey].TotalVolume;
          break;
      }
  }

  if (lastVolume === null) return [];

  for (const timeKey of sortedTimes) {
      const reading = todayLog[timeKey];
      if (reading && typeof reading.TotalVolume === 'number') {
        const currentVolume = reading.TotalVolume;
        let usage = currentVolume - lastVolume;
        
        if (usage < 0) { // Handle meter reset
            usage = currentVolume;
        }

        if (usage > 0) {
          data.push({
              name: timeKey.substring(0, 5).replace('-', ':'),
              usage: parseFloat(usage.toFixed(2)),
          });
        }

        lastVolume = currentVolume;
      }
  }

  return data;
}

function getWeeklyData(allLogs: Record<string, any>, now: Date): HistoricalData[] {
  const weekDays = eachDayOfInterval({
    start: subDays(now, 6),
    end: now,
  });

  return weekDays.map(day => {
    const dateString = format(day, 'yyyy-MM-dd');
    const prevDateString = format(subDays(day, 1), 'yyyy-MM-dd');

    const lastVolDay = getLastVolumeForDay(allLogs[dateString]);
    const lastVolPrevDay = getLastVolumeForDay(allLogs[prevDateString]);

    let dailyTotal = 0;
    if (lastVolDay !== null && lastVolPrevDay !== null) {
        const usage = lastVolDay - lastVolPrevDay;
        if(usage >= 0) dailyTotal = usage;
    }
    
    return {
      name: format(day, 'EEE dd MMM'),
      usage: parseFloat(dailyTotal.toFixed(1)),
    };
  });
}

function getMonthlyData(allLogs: Record<string, any>, now: Date): HistoricalData[] {
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const currentYear = getYear(now);
  const monthlyTotals: number[] = Array(12).fill(0);
  
  const sortedDateKeys = Object.keys(allLogs).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort();

  for(const dateStr of sortedDateKeys) {
      const date = parseISO(dateStr);
      if (getYear(date) === currentYear) {
        const prevDateString = format(subDays(date, 1), 'yyyy-MM-dd');
        const lastVolDay = getLastVolumeForDay(allLogs[dateStr]);
        const lastVolPrevDay = getLastVolumeForDay(allLogs[prevDateString]);

        let dailyTotal = 0;
        if(lastVolDay !== null && lastVolPrevDay !== null) {
            const usage = lastVolDay - lastVolPrevDay;
            if (usage >= 0) dailyTotal = usage;
        }

        monthlyTotals[date.getMonth()] += dailyTotal;
      }
  }

  return monthNames.map((name, index) => ({
    name: name,
    usage: parseFloat(monthlyTotals[index].toFixed(1)),
  }));
}

function getHourlyUsageForDay(dayLog: Record<string, any>): Record<number, number> {
    const hourlyTotals: Record<number, number> = {};
    for (let i=0; i<24; i++) hourlyTotals[i] = 0;

    if (!dayLog || typeof dayLog !== 'object') {
        return hourlyTotals;
    }
    const timeRegex = /^\d{2}-\d{2}-\d{2}$/;
    const sortedTimes = Object.keys(dayLog).filter(t => timeRegex.test(t)).sort();

    let lastVolume: number | null = null;
    for (const timeKey of sortedTimes) {
      if (dayLog[timeKey] && typeof dayLog[timeKey].TotalVolume === 'number') {
        lastVolume = dayLog[timeKey].TotalVolume;
        break;
      }
    }

    if (lastVolume === null) return hourlyTotals;

    for (const timeKey of sortedTimes) {
        const reading = dayLog[timeKey];
        if (reading && typeof reading.TotalVolume === 'number') {
            const currentVolume = reading.TotalVolume;
            let usage = currentVolume - lastVolume;
            if (usage < 0) usage = currentVolume; // Handle meter resets
            
            if (usage > 0) {
              const hour = parseInt(timeKey.substring(0, 2), 10);
              hourlyTotals[hour] += usage;
            }

            lastVolume = currentVolume;
        }
    }
    return hourlyTotals;
}

function findPeak(hourlyUsage: Record<number, number>, startHour: number, endHour: number): { time: string; usage: number } | null {
    let peakUsage = 0;
    let peakHour = -1;

    for (let hour = startHour; hour < endHour; hour++) {
        const usage = hourlyUsage[hour] || 0;
        if (usage > peakUsage) {
            peakUsage = usage;
            peakHour = hour;
        }
    }

    if (peakHour === -1 || peakUsage <= 0) return null;

    const nextHour = peakHour + 1;
    const timeFormat = (h: number) => h < 12 ? `${h} AM` : h === 12 ? '12 PM' : `${h-12} PM`;
    
    return {
        time: `${timeFormat(peakHour)} - ${timeFormat(nextHour)}`,
        usage: parseFloat(peakUsage.toFixed(1))
    };
}

function getWeekTotal(allLogs: Record<string, any>, endDate: Date, offsetDays: number): number {
    let total = 0;
    for (let i = 0; i < 7; i++) {
        const day = subDays(endDate, i + offsetDays);
        const dayKey = format(day, 'yyyy-MM-dd');
        const prevDayKey = format(subDays(day, 1), 'yyyy-MM-dd');
        
        const dayLastVol = getLastVolumeForDay(allLogs[dayKey]);
        const prevDayLastVol = getLastVolumeForDay(allLogs[prevDayKey]);

        if (dayLastVol !== null && prevDayLastVol !== null) {
            const dailyUsage = dayLastVol - prevDayLastVol;
            if (dailyUsage >= 0) total += dailyUsage;
        }
    }
    return total;
}

    

    