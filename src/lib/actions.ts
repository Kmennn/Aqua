
'use server';

import {
  getPersonalizedWaterConservationTips,
  type PersonalizedWaterConservationTipsOutput,
} from '@/ai/flows/personalized-water-conservation-tips';
import {
  getUsageInsights,
  type UsageInsightsOutput,
} from '@/ai/flows/usage-insights';
import {
  getHistoricalWaterData,
  getWaterUsageStats,
  getUsageAnalysis,
  type HistoricalData,
  type Period,
  type WaterUsageStats,
  type UsageAnalysis,
} from '@/ai/flows/historical-water-data';
import { waterDataService } from '@/lib/data';

const mockTips: PersonalizedWaterConservationTipsOutput = [
    {
      title: 'Install a Faucet Aerator',
      description: 'Easily screw on a faucet aerator to your kitchen and bathroom sinks. This simple device can reduce water flow by 30% or more without sacrificing pressure.',
      estimatedSavings: 'Up to 1,000 liters/month',
    },
    {
      title: 'Switch to a Low-Flow Showerhead',
      description: 'Replace your old showerhead with a modern, low-flow model. This can cut your shower water usage by up to 40% while still providing a refreshing shower.',
      estimatedSavings: '1,500 - 2,500 liters/month',
    },
    {
      title: 'Only Run Full Loads',
      description: 'Make sure your dishwasher and washing machine are completely full before running them. This maximizes efficiency and saves a significant amount of water per cycle.',
      estimatedSavings: '500 - 1,200 liters/month',
    },
];

export async function getAITipsAction(consumption: number, isLeak: boolean): Promise<PersonalizedWaterConservationTipsOutput> {
  try {
    const aiInput = waterDataService.getAiInput(consumption, isLeak);
    const tips = await getPersonalizedWaterConservationTips(aiInput);
    
    if (!tips || tips.length === 0) {
      // Fallback to mock data if AI returns an empty array
      return mockTips;
    }
    
    return tips;
  } catch (error) {
    console.error("Error fetching AI tips:", error);
    // In case of any API error, return mock data
    return mockTips;
  }
}

export async function getUsageInsightsAction(stats: WaterUsageStats): Promise<UsageInsightsOutput> {
    const settings = waterDataService.getUserSettings();
    try {
        const insights = await getUsageInsights({
            todayUsage: stats.today,
            weeklyAverage: stats.weeklyAverage,
            monthlyTotal: stats.monthlyTotal,
            dailyLimit: settings.dailyLimit,
            monthlyLimit: settings.monthlyLimit,
        });
        return insights;
    } catch (error) {
        console.error("Error fetching usage insights:", error);
        return [
            { id: 'daily', title: 'Error', message: 'Could not load AI insights at this time.' }
        ];
    }
}

export async function getHistoricalDataAction(period: Period): Promise<HistoricalData[]> {
  try {
    const historicalData = await getHistoricalWaterData({ period });
    return historicalData;
  } catch (error) {
    console.error(`Error fetching historical data for period: ${period}`, error);
    return [];
  }
}

export async function getWaterUsageStatsAction(): Promise<WaterUsageStats> {
  try {
    const stats = await getWaterUsageStats();
    return stats;
  } catch (error) {
    console.error('Error fetching water usage stats', error);
    return {
      today: null,
      yesterday: null,
      weeklyAverage: null,
      monthlyTotal: null,
    };
  }
}

export async function getUsageAnalysisAction(): Promise<UsageAnalysis> {
    try {
        const analysis = await getUsageAnalysis();
        return analysis;
    } catch (error) {
        console.error('Error fetching usage analysis data', error);
        return {
            morningPeak: null,
            eveningPeak: null,
            currentWeekTotal: 0,
            previousWeekTotal: 0,
        };
    }
}
