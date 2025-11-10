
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
  prompt: `
You are an AI water conservation assistant. Your job is to give short, smart, and actionable water usage insights.  
Use the provided data to determine whether the user is **below**, **near**, or **above** their usage limits.  
Give advice that changes based on performance.

Generate exactly **three insights**:
1. Daily — compares today's usage vs daily limit.  
2. Weekly — uses weekly average trend.  
3. Monthly — compares total usage vs monthly limit.

Each insight must have:
- id: "daily", "weekly", or "monthly"
- title: short and friendly (e.g., "💧 Daily Insight", "📅 Weekly Pulse", "📆 Monthly Review")
- message: 2-3 sentences that explain how they did **and** give at least one specific action to improve.

Use this logic for tone and suggestions:
- ✅ If usage < 70% of the limit → praise efficiency (e.g., "Great job staying under your goal today!").
- ⚠️ If usage is between 70%-100% of limit → caution gently (e.g., "You're close to your daily limit. Try spacing out water-heavy tasks.").
- ❌ If usage > 100% of limit → highlight overuse and give a specific fix (e.g., "You've exceeded your daily goal. Try shorter showers or fixing leaks.").

Also for weekly and monthly insights:
- If the weekly average or monthly total exceeds limits → focus on reducing habits, e.g.:
  "Your weekly average is higher than usual. Reducing wash cycles and quick rinses can help."
- If within limits → encourage maintenance.

Now analyze the data below and generate the 3 insights:
- Today's usage: {{{todayUsage}}} L (Daily limit: {{{dailyLimit}}} L)
- Weekly average: {{{weeklyAverage}}} L/day
- Monthly total: {{{monthlyTotal}}} L (Monthly limit: {{{monthlyLimit}}} L)

Make insights human-sounding, short, and motivating.
Do not repeat numbers in all three unless needed.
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
