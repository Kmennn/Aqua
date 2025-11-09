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

    // --- DEBUGGING LOG ---
    if (period === 'Day') {
        const testDate = '2025-11-09';
        const testHour = '15';
        const specificLog = allLogs[testDate]?.[testHour];
        if (specificLog) {
            console.log(`Analytics for ${testDate} at ${testHour}:00 -`, { TotalVolume: specificLog.TotalVolume });
        } else {
            console.log(`No data found for ${testDate} at ${testHour}:00.`);
        }
    }
    // --- END DEBUGGING LOG ---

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
        const yesterdayUsage = allLogs[yesterdayStr]?.TotalVolume ?? 0;

        let weeklyTotal = 0;
        let daysWithData = 0;
        for (let i = 0; i < 7; i++) {
            const dayStr = format(subDays(now, i), 'yyyy-MM-dd');
            if (allLogs[dayStr]?.TotalVolume) {
                weeklyTotal += allLogs[dayStr].TotalVolume;
                daysWithData++;
            }
        }
        const weeklyAverage = daysWithData > 0 ? weeklyTotal / daysWithData : 0;
        
        let monthlyTotal = 0;
        const currentMonthStr = format(now, 'yyyy-MM');
        for (const dateStr in allLogs) {
             if (dateRegex.test(dateStr) && dateStr.startsWith(currentMonthStr)) {
                const logDate = parse(dateStr, 'yyyy-MM-dd', new Date());
                if (isValid(logDate) && isSameMonth(logDate, now) && allLogs[dateStr]?.TotalVolume) {
                    monthlyTotal += allLogs[dateStr].TotalVolume;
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
  if (!todayLog) return [];

  const data: HistoricalData[] = [];
  for (let i = 0; i < 24; i++) {
    const hour = i.toString().padStart(2, '0');
    const usage = todayLog[hour]?.TotalVolume ?? 0;
    data.push({
      name: `${hour}:00`,
      usage: parseFloat(usage.toFixed(1)),
    });
  }
  return data;
}

function getWeeklyData(allLogs: Record<string, any>, now: Date): HistoricalData[] {
  const startOfCurrentWeek = startOfWeek(now, { weekStartsOn: 1 });
  const daysOfWeek = eachDayOfInterval({
    start: startOfCurrentWeek,
    end: endOfWeek(now, { weekStartsOn: 1 }),
  });

  return daysOfWeek.map(day => {
    const dateString = format(day, 'yyyy-MM-dd');
    const usage = allLogs[dateString]?.TotalVolume ?? 0;
    return {
      name: format(day, 'EEE'),
      usage: parseFloat(usage.toFixed(1)),
    };
  });
}

function getMonthlyData(allLogs: Record<string, any>, now: Date): HistoricalData[] {
  const monthlyTotals: Record<string, number> = {};
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

  for (const dateStr in allLogs) {
    if (dateRegex.test(dateStr)) {
        const logDate = parse(dateStr, 'yyyy-MM-dd', new Date());
        if (isValid(logDate)) {
          const monthKey = format(logDate, 'yyyy-MM');
          const dailyTotal = allLogs[dateStr]?.TotalVolume ?? 0;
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
