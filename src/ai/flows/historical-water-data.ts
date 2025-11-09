'use server';
/**
 * @fileOverview A data processing agent for historical water usage.
 *
 * - getHistoricalWaterData - A flow that fetches and processes historical water data.
 * - getWaterUsageStats - A flow that calculates key statistics.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, get } from 'firebase/database';
import { firebaseConfig } from '@/firebase/config';
import { format, subDays, startOfWeek, eachDayOfInterval, endOfWeek, parse, isValid, subMonths, getMonth, isSameMonth } from 'date-fns';

// Initialize Firebase for the flow
const firebaseApp = initializeApp(firebaseConfig, 'historical-data-flow');
const db = getDatabase(firebaseApp);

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
    yesterday: z.number(),
    weeklyAverage: z.number(),
    monthlyTotal: z.number(),
});
export type WaterUsageStats = z.infer<typeof WaterUsageStatsSchema>;


// --- Main Exported Functions ---

export const getHistoricalWaterData = ai.defineFlow(
  {
    name: 'getHistoricalWaterData',
    inputSchema: GetHistoricalWaterDataInput,
    outputSchema: z.array(HistoricalDataSchema),
  },
  async ({ period }) => {
    const flowLogsRef = ref(db, 'FlowLogs');
    const snapshot = await get(flowLogsRef);
    if (!snapshot.exists()) {
      console.log("Flow 'getHistoricalWaterData': No 'FlowLogs' data found in database.");
      return [];
    }

    const allLogs: Record<string, any> = snapshot.val();
    const now = new Date();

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
        const flowLogsRef = ref(db, 'FlowLogs');
        const snapshot = await get(flowLogsRef);
        if (!snapshot.exists()) {
            return { yesterday: 0, weeklyAverage: 0, monthlyTotal: 0 };
        }
        const allLogs: Record<string, any> = snapshot.val();
        const now = new Date();
        const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

        const yesterdayStr = format(subDays(now, 1), 'yyyy-MM-dd');
        let yesterdayUsage = 0;
        if (allLogs[yesterdayStr]) {
           yesterdayUsage = Object.values(allLogs[yesterdayStr]).reduce((sum: number, entry: any) => sum + (entry.TotalVolume || 0), 0);
        }
        

        let weeklyTotal = 0;
        let daysWithData = 0;
        for (let i = 0; i < 7; i++) {
            const dayStr = format(subDays(now, i), 'yyyy-MM-dd');
            if (dateRegex.test(dayStr) && allLogs[dayStr]) {
                 const dailyTotal = Object.values(allLogs[dayStr]).reduce((sum: number, entry: any) => sum + (entry.TotalVolume || 0), 0);
                if (dailyTotal > 0) {
                    weeklyTotal += dailyTotal;
                    daysWithData++;
                }
            }
        }
        const weeklyAverage = daysWithData > 0 ? weeklyTotal / daysWithData : 0;
        
        let monthlyTotal = 0;
        const currentMonthStr = format(now, 'yyyy-MM');
        for (const dateStr in allLogs) {
             if (dateRegex.test(dateStr) && dateStr.startsWith(currentMonthStr)) {
                const logDate = parse(dateStr, 'yyyy-MM-dd', new Date());
                if (isValid(logDate) && isSameMonth(logDate, now) && allLogs[dateStr]) {
                    const dailyTotal = Object.values(allLogs[dateStr]).reduce((sum: number, entry: any) => sum + (entry.TotalVolume || 0), 0);
                    monthlyTotal += dailyTotal;
                }
             }
        }
        
        return {
            yesterday: parseFloat(yesterdayUsage.toFixed(1)),
            weeklyAverage: parseFloat(weeklyAverage.toFixed(1)),
            monthlyTotal: parseFloat(monthlyTotal.toFixed(1)),
        };
    }
)


// --- Helper Functions ---

function getDailyData(allLogs: Record<string, any>, now: Date): HistoricalData[] {
  const todayStr = format(now, 'yyyy-MM-dd');
  const todayLog = allLogs[todayStr];
  if (!todayLog || typeof todayLog !== 'object') {
    return [];
  }

  const data: HistoricalData[] = [];
  const timeRegex = /^\d{2}-\d{2}-\d{2}$/; // HH-mm-ss format

  for (const timeKey in todayLog) {
    // Ensure the key is a valid time format and the entry has TotalVolume
    if (timeRegex.test(timeKey) && todayLog[timeKey]?.TotalVolume !== undefined) {
      const usage = todayLog[timeKey].TotalVolume;
      data.push({
        // Format the time as HH:MM for the chart label
        name: timeKey.substring(0, 5).replace('-', ':'),
        usage: parseFloat(usage.toFixed(2)),
      });
    }
  }

  // Sort by time to ensure the chart is chronological
  return data.sort((a, b) => a.name.localeCompare(b.name));
}


function getWeeklyData(allLogs: Record<string, any>, now: Date): HistoricalData[] {
  const weekDays = eachDayOfInterval({
    start: subDays(now, 6),
    end: now,
  });
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

  return weekDays.map(day => {
    const dateString = format(day, 'yyyy-MM-dd');
    let dailyTotal = 0;
    
    // Check if a log for the specific date exists and is a valid date string
    if (dateRegex.test(dateString) && allLogs[dateString] && typeof allLogs[dateString] === 'object') {
      // Sum the TotalVolume from all child nodes for that day
      dailyTotal = Object.values(allLogs[dateString]).reduce((sum: number, entry: any) => {
        return sum + (entry && typeof entry.TotalVolume === 'number' ? entry.TotalVolume : 0);
      }, 0);
    }
    
    return {
      name: format(day, 'EEE'), // Format day as 'Mon', 'Tue', etc.
      usage: parseFloat(dailyTotal.toFixed(1)),
    };
  });
}

function getMonthlyData(allLogs: Record<string, any>, now: Date): HistoricalData[] {
  const monthlyTotals: Record<string, number> = {};
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

  for (const dateStr in allLogs) {
    if (dateRegex.test(dateStr)) {
        const logDate = parse(dateStr, 'yyyy-MM-dd', new Date());
        if (isValid(logDate) && allLogs[dateStr]) {
          const monthKey = format(logDate, 'yyyy-MM');
          const dailyTotal = Object.values(allLogs[dateStr]).reduce((sum: number, entry: any) => sum + (entry.TotalVolume || 0), 0);
          if (dailyTotal > 0) {
            monthlyTotals[monthKey] = (monthlyTotals[monthKey] || 0) + dailyTotal;
          }
        }
    }
  }

  const last12Months = eachDayOfInterval({
    start: subMonths(now, 11),
    end: now,
  }).reduce<Date[]>((acc, d) => {
    if (acc.length === 0 || !isSameMonth(d, acc[acc.length - 1])) {
      acc.push(d);
    }
    return acc;
  }, []);

  return last12Months.map(monthStart => {
    const monthKey = format(monthStart, 'yyyy-MM');
    return {
      name: format(monthStart, 'MMM'),
      usage: parseFloat((monthlyTotals[monthKey] || 0).toFixed(1)),
    };
  });
}
