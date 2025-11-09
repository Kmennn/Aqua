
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
import { format, subDays, eachDayOfInterval, getYear, startOfDay, endOfDay, isWithinInterval } from 'date-fns';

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
);

export const getUsageAnalysis = ai.defineFlow(
    {
        name: 'getUsageAnalysis',
        outputSchema: UsageAnalysisSchema
    },
    async () => {
        const flowLogsRef = ref(db, 'FlowLogs');
        const snapshot = await get(flowLogsRef);
        if (!snapshot.exists()) {
            return { morningPeak: null, eveningPeak: null, currentWeekTotal: 0, previousWeekTotal: 0 };
        }

        const allLogs: Record<string, any> = snapshot.val();
        const now = new Date();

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
  // Find the first valid reading to establish a baseline
  for (const timeKey of sortedTimes) {
      if (todayLog[timeKey] && typeof todayLog[timeKey].TotalVolume === 'number') {
          lastVolume = todayLog[timeKey].TotalVolume;
          break;
      }
  }


  for (const timeKey of sortedTimes) {
      const reading = todayLog[timeKey];
      if (reading && typeof reading.TotalVolume === 'number') {
        const currentVolume = reading.TotalVolume;
        let usage = currentVolume - lastVolume;

        console.log(`Time: ${timeKey} | Previous Volume: ${lastVolume.toFixed(2)}L | Current Volume: ${currentVolume.toFixed(2)}L | Difference: ${usage.toFixed(2)}L`);
        
        // Ignore resets or invalid readings
        if (usage < 0) { 
            usage = 0; 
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

function calculateTotalDayUsage(dayLog: Record<string, any>): number {
    if (!dayLog || typeof dayLog !== 'object') {
        return 0;
    }
    const timeRegex = /^\d{2}-\d{2}-\d{2}$/;
    const sortedTimes = Object.keys(dayLog).filter(t => timeRegex.test(t)).sort();

    if (sortedTimes.length < 2) {
        return 0;
    }

    let firstVolume = 0;
    let lastVolume = 0;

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
    
    const totalUsage = lastVolume - firstVolume;

    return totalUsage > 0 ? totalUsage : 0;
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
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const currentYear = getYear(now);
  const monthlyTotals: number[] = Array(12).fill(0);

  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

  for (const dateStr in allLogs) {
    if (dateRegex.test(dateStr)) {
      const [year, month, day] = dateStr.split('-').map(Number);
      if (year === currentYear) {
        const dailyTotal = calculateTotalDayUsage(allLogs[dateStr]);
        if (dailyTotal > 0) {
          monthlyTotals[month - 1] += dailyTotal;
        }
      }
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

    let lastVolume = 0;
    // Establish a baseline from the first valid reading
    for (const timeKey of sortedTimes) {
      if (dayLog[timeKey] && typeof dayLog[timeKey].TotalVolume === 'number') {
        lastVolume = dayLog[timeKey].TotalVolume;
        break;
      }
    }

    for (const timeKey of sortedTimes) {
        const reading = dayLog[timeKey];
        if (reading && typeof reading.TotalVolume === 'number') {
            const currentVolume = reading.TotalVolume;
            let usage = currentVolume - lastVolume;
            if (usage < 0) usage = 0;
            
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
    let peakUsage = -1;
    let peakHour = -1;

    for (let hour = startHour; hour < endHour; hour++) {
        const usage = hourlyUsage[hour] || 0;
        if (usage > peakUsage) {
            peakUsage = usage;
            peakHour = hour;
        }
    }

    if (peakHour === -1 || peakUsage === 0) return null;

    const nextHour = peakHour + 1;
    const timeFormat = (h: number) => h < 12 ? `${h} AM` : h === 12 ? '12 PM' : `${h-12} PM`;
    
    return {
        time: `${timeFormat(peakHour)} - ${timeFormat(nextHour)}`,
        usage: parseFloat(peakUsage.toFixed(1))
    };
}

function getWeekTotal(allLogs: Record<string, any>, endDate: Date, offsetDays: number): number {
    const startDate = subDays(endDate, 6 + offsetDays);
    const targetEndDate = subDays(endDate, offsetDays);
    
    const interval = {
        start: startOfDay(startDate),
        end: endOfDay(targetEndDate)
    };

    let total = 0;
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    for (const dateStr in allLogs) {
        if(dateRegex.test(dateStr)) {
            const [year, month, day] = dateStr.split('-').map(Number);
            const entryDate = new Date(year, month - 1, day);
            if (isWithinInterval(entryDate, interval)) {
                total += calculateTotalDayUsage(allLogs[dateStr]);
            }
        }
    }
    return total;
}

    