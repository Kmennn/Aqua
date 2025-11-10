
'use server';

/**
 * @fileOverview Generates personalized insights on water usage patterns.
 *
 * - getUsageInsights - A function that generates insights based on daily, weekly, and monthly usage.
 * - UsageInsightsInput - The input type for the getUsageInsights function.
 * - UsageInsightsOutput - The return type for the getUsageInsights function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const UsageInsightsInputSchema = z.object({
  todayUsage: z.number().nullable().describe("Today's water usage in Liters."),
  dailyLimit: z.number().describe('The user\'s daily water consumption limit in Liters.'),
  weeklyAverage: z.number().nullable().describe('The average daily water usage over the last 7 days in Liters.'),
  monthlyTotal: z.number().nullable().describe('The total water usage for the current month in Liters.'),
  monthlyLimit: z.number().describe('The user\'s monthly water consumption limit in Liters.'),
});
export type UsageInsightsInput = z.infer<typeof UsageInsightsInputSchema>;

const UsageInsightsOutputSchema = z.array(
  z.object({
    id: z.enum(['daily', 'weekly', 'monthly']),
    title: z.string().describe('A short, catchy title for the insight (e.g., "Daily Check-in").'),
    message: z.string().describe('The personalized insight message, limited to 1-2 sentences.'),
  })
);
export type UsageInsightsOutput = z.infer<typeof UsageInsightsOutputSchema>;

export async function getUsageInsights(input: UsageInsightsInput): Promise<UsageInsightsOutput> {
  // If there's not enough data, return a default message.
  if (input.todayUsage === null && input.weeklyAverage === null && input.monthlyTotal === null) {
    return [
      {
        id: 'daily',
        title: '💧 Daily Insight',
        message: 'Not enough data to generate insights yet. Start using water to see your stats!',
      },
      {
        id: 'weekly',
        title: '📅 Weekly Pulse',
        message: 'No weekly data available. Check back after a few days of usage.',
      },
      {
        id: 'monthly',
        title: '📆 Monthly Review',
        message: 'No monthly data available yet. Your monthly summary will appear here.',
      },
    ];
  }
  return usageInsightsFlow(input);
}

const insightsPrompt = ai.definePrompt({
  name: 'usageInsightsPrompt',
  input: { schema: UsageInsightsInputSchema },
  output: { schema: UsageInsightsOutputSchema },
  prompt: `You are an AI water conservation assistant. Your goal is to provide short, encouraging, and actionable insights based on the user's water usage data.
Generate exactly three insights: one for daily, one for weekly, and one for monthly usage.
The 'id' for each insight must be 'daily', 'weekly', or 'monthly'.
Keep each message to a maximum of 2-3 sentences. Be conversational and encouraging.

If usage is high or limits are exceeded, suggest at least one practical, actionable way to reduce consumption.

Analyze the following data:
- Today's usage: {{{todayUsage}}} L (Daily limit: {{{dailyLimit}}} L)
- Weekly average daily usage: {{{weeklyAverage}}} L/day
- Monthly total usage: {{{monthlyTotal}}} L (Monthly limit: {{{monthlyLimit}}} L)

Here are some examples of good insights and suggestions:
- If today's usage is well below the limit: "Great job today! You've used only 65% of your daily water limit. Keep up the excellent work."
- If today's usage exceeds the limit: "You've exceeded your daily limit by 20%. Try taking shorter showers or checking for dripping faucets."
- If the weekly average is high: "Your average daily use this week is trending high. Consider spacing out laundry loads to balance your consumption."
- If the monthly total is on track: "You're on track to stay within your monthly goal. Your consistent efforts are making a difference!"
- When suggesting improvements, be specific: "Fixing a dripping tap can save over 100 liters a week." or "Try reducing shower time by just 2 minutes."

Now, generate the three insights for the provided data.
`,
});

const usageInsightsFlow = ai.defineFlow(
  {
    name: 'usageInsightsFlow',
    inputSchema: UsageInsightsInputSchema,
    outputSchema: UsageInsightsOutputSchema,
  },
  async (input) => {
    console.log('Generating insights with input:', input);
    const { output } = await insightsPrompt(input);
    console.log('Raw Gemini API response:', output);
    if (!output || output.length === 0) {
      throw new Error('AI failed to generate insights.');
    }
    // Ensure titles are correct
    return output.map(item => {
        if (item.id === 'daily') return {...item, title: '💧 Daily Insight'};
        if (item.id === 'weekly') return {...item, title: '📅 Weekly Pulse'};
        if (item.id === 'monthly') return {...item, title: '📆 Monthly Review'};
        return item;
    });
  }
);
