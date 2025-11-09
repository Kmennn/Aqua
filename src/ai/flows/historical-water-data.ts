
'use server';
/**
 * @fileOverview A data processing agent for historical water usage.
 *
 * - getHistoricalWaterData - A flow that fetches and processes historical water data.
 * - getWaterUsageStats - A flow that calculates key statistics.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, get } from 'firebase/database';
import { firebaseConfig } from '@/firebase/config';
import { format, subDays, eachDayOfInterval } from 'date-fns';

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
    console.log("Retrieved FlowLogs data from Firebase:", JSON.stringify(allLogs, null, 2));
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

        const yesterdayStr = format(subDays(now, 1), 'yyyy-MM-dd');
        const yesterdayUsage = calculateTotalDayUsage(allLogs[yesterdayStr]);
        
        let weeklyTotal = 0;
        let daysWithData = 0;
        for (let i = 0; i < 7; i++) {
            const dayStr = format(subDays(now, i), 'yyyy-MM-dd');
            if(allLogs[dayStr]){
                const dailyTotal = calculateTotalDayUsage(allLogs[dayStr]);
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
             const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
             if (dateRegex.test(dateStr) && dateStr.startsWith(currentMonthStr)) {
                monthlyTotal += calculateTotalDayUsage(allLogs[dateStr]);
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
  
  const sortedTimes = Object.keys(todayLog).filter(t => timeRegex.test(t)).sort();
  
  let lastVolume = 0;

  for (const timeKey of sortedTimes) {
      const reading = todayLog[timeKey];
      if (reading && typeof reading.TotalVolume === 'number') {
        const currentVolume = reading.TotalVolume;
        let usage = currentVolume - lastVolume;

        console.log(`Time: ${timeKey} | Previous Volume: ${lastVolume.toFixed(2)}L | Current Volume: ${currentVolume.toFixed(2)}L | Difference: ${usage.toFixed(2)}L`);
        
        // Ignore resets or invalid readings
        if (usage <= 0) { 
            usage = 0; 
        }

        data.push({
            name: timeKey.substring(0, 5).replace('-', ':'),
            usage: parseFloat(usage.toFixed(2)),
        });

        lastVolume = currentVolume;
      }
  }

  return data;
}

function calculateTotalDayUsage(dayLog: Record<string, any>): number {
    if (!dayLog || typeof dayLog !== 'object') {
        return 0;
    }
    const timeRegex = /^\d{2}-\d{2}-\d{2}$/;
    const sortedTimes = Object.keys(dayLog).filter(t => timeRegex.test(t)).sort();

    if (sortedTimes.length === 0) {
        return 0;
    }

    let totalUsage = 0;
    let lastVolume = 0;

    for (const timeKey of sortedTimes) {
        const reading = dayLog[timeKey];
        if (reading && typeof reading.TotalVolume === 'number') {
            const currentVolume = reading.TotalVolume;
            const usage = currentVolume - lastVolume;

            if (usage > 0) {
                totalUsage += usage;
            }
            
            lastVolume = currentVolume;
        }
    }
    return totalUsage;
}


function getWeeklyData(allLogs: Record<string, any>, now: Date): HistoricalData[] {
  const weekDays = eachDayOfInterval({
    start: subDays(now, 6),
    end: now,
  });

  return weekDays.map(day => {
    const dateString = format(day, 'yyyy-MM-dd');
    const dailyTotal = calculateTotalDayUsage(allLogs[dateString]);
    
    return {
      name: format(day, 'EEE dd MMM'),
      usage: parseFloat(dailyTotal.toFixed(1)),
    };
  });
}

function getMonthlyData(allLogs: Record<string, any>, now: Date): HistoricalData[] {
  const data: HistoricalData[] = [];
  const currentMonthStr = format(now, 'yyyy-MM');
  
  const relevantDays: Record<string, { total: number; date: Date }> = {};

  for (const dateStr in allLogs) {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (dateRegex.test(dateStr) && dateStr.startsWith(currentMonthStr)) {
        const dailyTotal = calculateTotalDayUsage(allLogs[dateStr]);
        if (dailyTotal > 0) {
            // Re-create a Date object to avoid timezone issues.
            const [year, month, day] = dateStr.split('-').map(Number);
            const dateObj = new Date(year, month - 1, day);
            relevantDays[dateStr] = { total: dailyTotal, date: dateObj };
        }
    }
  }

  const sortedDays = Object.values(relevantDays).sort((a,b) => a.date.getTime() - b.date.getTime());

  for(const dayData of sortedDays){
    data.push({
        name: format(dayData.date, 'dd MMM'),
        usage: parseFloat(dayData.total.toFixed(1))
    });
  }
  
  return data;
}
