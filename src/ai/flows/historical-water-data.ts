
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

        const todayKey = format(now, 'yyyy-MM-dd');
        const todayLastVolume = getLastVolumeForDay(allLogs[todayKey]);

        const yesterdayDate = subDays(now, 1);
        const yesterdayKey = format(yesterdayDate, 'yyyy-MM-dd');
        const yesterdayLastVolume = getLastVolumeForDay(allLogs[yesterdayKey]);
        
        const dayBeforeYesterdayDate = subDays(now, 2);
        const dayBeforeYesterdayKey = format(dayBeforeYesterdayDate, 'yyyy-MM-dd');
        const dayBeforeYesterdayLastVolume = getLastVolumeForDay(allLogs[dayBeforeYesterdayKey]);
        
        let yesterdayUsage = null;
        if (yesterdayLastVolume !== null && dayBeforeYesterdayLastVolume !== null) {
            yesterdayUsage = yesterdayLastVolume - dayBeforeYesterdayLastVolume;
            console.log(`✅ Yesterday's Usage (Calculated): ${yesterdayUsage.toFixed(1)} L`);
        } else if (yesterdayLastVolume !== null) {
            // Fallback for when we only have yesterday's data but not the day before
            console.log(`✅ Yesterday's Usage (TotalVolume Fallback): ${yesterdayLastVolume.toFixed(1)} L`);
            yesterdayUsage = yesterdayLastVolume;
        } else {
            console.log("⚠️ No data available for yesterday.");
        }


        // Weekly Average & Monthly Total
        let weeklyTotal = 0;
        let monthlyTotal = 0;
        let daysWithData = 0;
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();

        const sortedDateKeys = Object.keys(allLogs).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort();
        const dailyUsages: Record<string, number> = {};

        for(const dateStr of sortedDateKeys) {
            const prevDateString = format(subDays(parseISO(dateStr), 1), 'yyyy-MM-dd');
            const lastVolDay = getLastVolumeForDay(allLogs[dateStr]);
            const prevDayLastVol = getLastVolumeForDay(allLogs[prevDateString]);
            
            if(lastVolDay !== null && prevDayLastVol !== null) {
                const usage = lastVolDay - prevDayLastVol;
                if(usage >= 0) dailyUsages[dateStr] = usage;
            } else if (lastVolDay !== null) {
                 // Fallback for first day with data
                 dailyUsages[dateStr] = lastVolDay;
            }
        }
        
        const last7Days = eachDayOfInterval({ start: subDays(now, 6), end: now });
        for(const day of last7Days) {
            const dayKey = format(day, 'yyyy-MM-dd');
            if(dailyUsages[dayKey] !== undefined) {
                weeklyTotal += dailyUsages[dayKey];
                daysWithData++;
            }
        }

        for(const dayKey in dailyUsages) {
            const date = parseISO(dayKey);
            if(getYear(date) === currentYear && date.getMonth() === currentMonth) {
                monthlyTotal += dailyUsages[dayKey];
            }
        }

        const weeklyAverage = daysWithData > 0 ? weeklyTotal / daysWithData : null;
        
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
        const prevDayStr = format(subDays(now, 1), 'yyyy-MM-dd');
        const baselineVolume = getLastVolumeForDay(allLogs[prevDayStr]);

        const hourlyUsage = getHourlyUsageForDay(allLogs[todayStr], baselineVolume);
        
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

    // Check for new nested structure first
    const timeRegex = /^\d{2}-\d{2}-\d{2}$/;
    const sortedTimes = Object.keys(dayLog).filter(t => timeRegex.test(t)).sort((a,b) => b.localeCompare(a)); // sort descending
    
    if (sortedTimes.length > 0) {
        for (const time of sortedTimes) {
            const reading = dayLog[time];
            if (reading && typeof reading.TotalVolume === 'number') {
                return reading.TotalVolume;
            }
        }
    }
    
    // Fallback to old flat structure
    if (typeof dayLog.TotalVolume === 'number') {
        return dayLog.TotalVolume;
    }

    return null;
}

function getDailyData(allLogs: Record<string, any>, now: Date): HistoricalData[] {
  const todayStr = format(now, 'yyyy-MM-dd');
  const todayLog = allLogs[todayStr];
  if (!todayLog || typeof todayLog !== 'object') {
    return [];
  }
  
  const hourlyTotals: Record<number, { totalUsage: number, count: number }> = {};
  for(let i=0; i<24; i++) hourlyTotals[i] = { totalUsage: 0, count: 0 };
  
  const prevDateString = format(subDays(now, 1), 'yyyy-MM-dd');
  let prevVolume = getLastVolumeForDay(allLogs[prevDateString]);
  if(prevVolume === null) return []; // Cannot calculate hourly usage without previous day's baseline

  const timeRegex = /^\d{2}-\d{2}-\d{2}$/;
  const sortedTimes = Object.keys(todayLog).filter(t => timeRegex.test(t)).sort();

  if (sortedTimes.length > 0) {
      for(const timeKey of sortedTimes) {
          const reading = todayLog[timeKey];
          if(reading && typeof reading.TotalVolume === 'number') {
              const currentVolume = reading.TotalVolume;
              const diff = currentVolume - prevVolume;
              
              if(diff >= 0) {
                 const hour = parseInt(timeKey.substring(0, 2), 10);
                 hourlyTotals[hour].totalUsage += diff;
                 hourlyTotals[hour].count += 1;
              }
              prevVolume = currentVolume;
          }
      }
  }

  const result: HistoricalData[] = [];
  for(let i=0; i<24; i++) {
      result.push({
          name: `${i.toString().padStart(2, '0')}:00`,
          usage: parseFloat(hourlyTotals[i].totalUsage.toFixed(2)),
      })
  }

  return result;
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
    } else if (lastVolDay !== null) {
        dailyTotal = lastVolDay;
    }
    
    return {
      name: format(day, 'EEE'),
      usage: parseFloat(dailyTotal.toFixed(1)),
    };
  });
}

function getMonthlyData(allLogs: Record<string, any>, now: Date): HistoricalData[] {
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const currentYear = getYear(now);
  const monthlyTotals: number[] = Array(12).fill(0);
  
  const sortedDateKeys = Object.keys(allLogs).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort();
  const dailyUsages: Record<string, number> = {};

  for(const dateStr of sortedDateKeys) {
      const prevDateString = format(subDays(parseISO(dateStr), 1), 'yyyy-MM-dd');
      const lastVolDay = getLastVolume_safe(allLogs[dateStr]);
      const prevDayLastVol = getLastVolume_safe(allLogs[prevDateString]);
      if(lastVolDay !== null && prevDayLastVol !== null) {
        const usage = lastVolDay - prevDayLastVol;
        if(usage >= 0) dailyUsages[dateStr] = usage;
      } else if (lastVolDay !== null) {
        dailyUsages[dateStr] = lastVolDay;
      }
  }

  for(const dateStr in dailyUsages) {
      const date = parseISO(dateStr);
      if(getYear(date) === currentYear) {
          monthlyTotals[date.getMonth()] += dailyUsages[dateStr];
      }
  }


  return monthNames.map((name, index) => ({
    name: name,
    usage: parseFloat(monthlyTotals[index].toFixed(1)),
  }));
}

// A new safe helper to avoid conflicts
function getLastVolume_safe(dayLog: Record<string, any>): number | null {
    if (!dayLog || typeof dayLog !== 'object') return null;
    const timeRegex = /^\d{2}-\d{2}-\d{2}$/;
    const sortedTimes = Object.keys(dayLog).filter(t => timeRegex.test(t)).sort((a,b) => b.localeCompare(a));
    if (sortedTimes.length > 0) {
        const reading = dayLog[sortedTimes[0]];
        if (reading && typeof reading.TotalVolume === 'number') return reading.TotalVolume;
    }
    if (typeof dayLog.TotalVolume === 'number') return dayLog.TotalVolume;
    return null;
}

function getHourlyUsageForDay(dayLog: Record<string, any>, baselineVolume: number | null): Record<number, number> {
    const hourlyTotals: Record<number, number> = {};
    for (let i=0; i<24; i++) hourlyTotals[i] = 0;

    if (!dayLog || typeof dayLog !== 'object' || baselineVolume === null) {
        return hourlyTotals;
    }

    const timeRegex = /^\d{2}-\d{2}-\d{2}$/;
    const sortedTimes = Object.keys(dayLog).filter(t => timeRegex.test(t)).sort();

    let lastVolume: number | null = baselineVolume;

    if (sortedTimes.length > 0) {
        for (const timeKey of sortedTimes) {
            const reading = dayLog[timeKey];
            if (reading && typeof reading.TotalVolume === 'number') {
                const currentVolume = reading.TotalVolume;
                if(lastVolume !== null) {
                    let usage = currentVolume - lastVolume;
                    if (usage < 0) usage = 0; 
                    
                    const hour = parseInt(timeKey.substring(0, 2), 10);
                    hourlyTotals[hour] = (hourlyTotals[hour] || 0) + usage;
                }
                lastVolume = currentVolume;
            }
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
    const timeFormat = (h: number) => {
        if (h === 0 || h === 24) return '12 AM';
        if (h < 12) return `${h} AM`;
        if (h === 12) return '12 PM';
        return `${h-12} PM`;
    }
    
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
        
        const dayLastVol = getLastVolume_safe(allLogs[dayKey]);
        const prevDayLastVol = getLastVolume_safe(allLogs[prevDayKey]);

        if (dayLastVol !== null && prevDayLastVol !== null) {
            const dailyUsage = dayLastVol - prevDayLastVol;
            if (dailyUsage >= 0) total += dailyUsage;
        } else if (dayLastVol !== null) {
            total += dayLastVol;
        }
    }
    return total;
}
