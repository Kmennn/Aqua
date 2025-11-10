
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

// --- Schema Definitions ---
const UsageInsightsInputSchema = z.object({
  todayUsage: z.number().nullable().describe("Today's water usage in Liters."),
  dailyLimit: z.number().describe("The user's daily water consumption limit in Liters."),
  weeklyAverage: z.number().nullable().describe("The average daily water usage over the last 7 days in Liters."),
  monthlyTotal: z.number().nullable().describe("The total water usage for the current month in Liters."),
  monthlyLimit: z.number().describe("The user's monthly water consumption limit in Liters."),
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

// --- Main Function ---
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

  // 🧮 Compute usage ratios
  const dailyRatio = input.todayUsage && input.dailyLimit ? input.todayUsage / input.dailyLimit : null;
  const weeklyRatio =
    input.weeklyAverage && input.dailyLimit ? input.weeklyAverage / input.dailyLimit : null;
  const monthlyRatio =
    input.monthlyTotal && input.monthlyLimit ? input.monthlyTotal / input.monthlyLimit : null;

  // 🧠 Add derived statuses
  const enhancedInput = {
    ...input,
    dailyStatus:
      dailyRatio === null
        ? 'no data'
        : dailyRatio > 1
        ? 'above limit'
        : dailyRatio > 0.7
        ? 'near limit'
        : 'below limit',
    weeklyStatus:
      weeklyRatio === null
        ? 'no data'
        : weeklyRatio > 1
        ? 'above limit'
        : weeklyRatio > 0.7
        ? 'near limit'
        : 'below limit',
    monthlyStatus:
      monthlyRatio === null
        ? 'no data'
        : monthlyRatio > 1
        ? 'above limit'
        : monthlyRatio > 0.7
        ? 'near limit'
        : 'below limit',
  };

  // Run AI flow
  return usageInsightsFlow(enhancedInput);
}

// --- AI Prompt ---
const insightsPrompt = ai.definePrompt({
  name: 'usageInsightsPrompt',
  input: { schema: UsageInsightsInputSchema.extend({
    dailyStatus: z.string().optional(),
    weeklyStatus: z.string().optional(),
    monthlyStatus: z.string().optional(),
  }) },
  output: { schema: UsageInsightsOutputSchema },
  prompt: `
You are an AI water conservation assistant that analyzes the user's consumption behavior.

Use these pre-analyzed statuses to determine tone:
- dailyStatus = "below limit", "near limit", or "above limit"
- weeklyStatus = same
- monthlyStatus = same

Generate exactly three short insights (daily, weekly, monthly) using the following:
- If "below limit": praise and motivate to maintain habits.
- If "near limit": warn gently and suggest one or two small changes.
- If "above limit": clearly warn that the user has exceeded limits and provide at least one specific fix (e.g., shorter showers, fix leaks, reuse water).

Focus on clear, friendly, and actionable advice (2–3 sentences).

Data:
- Today's usage: {{{todayUsage}}} L (limit: {{{dailyLimit}}})
- Weekly average: {{{weeklyAverage}}} L/day
- Monthly total: {{{monthlyTotal}}} L (limit: {{{monthlyLimit}}})
- Daily status: {{{dailyStatus}}}
- Weekly status: {{{weeklyStatus}}}
- Monthly status: {{{monthlyStatus}}}

Example:
- Above limit → "You've used more than your limit today. Try reusing RO water for cleaning and take 2-minute shorter showers."
- Near limit → "You're close to your target. Delay water-intensive chores until tomorrow to stay within limits."
- Below limit → "Excellent work conserving water! Keeping showers short is making a real difference."

Generate 3 JSON objects with id = "daily", "weekly", "monthly".
`,
});

// --- AI Flow ---
const usageInsightsFlow = ai.defineFlow(
  {
    name: 'usageInsightsFlow',
    inputSchema: UsageInsightsInputSchema.extend({
      dailyStatus: z.string().optional(),
      weeklyStatus: z.string().optional(),
      monthlyStatus: z.string().optional(),
    }),
    outputSchema: UsageInsightsOutputSchema,
  },
  async (input) => {
    console.log('Generating insights with enhanced input:', input);
    const { output } = await insightsPrompt(input);
    console.log('Raw Gemini API response:', output);

    if (!output || output.length === 0) {
      throw new Error('AI failed to generate insights.');
    }

    // Ensure titles are correctly assigned
    return output.map((item) => {
      if (item.id === 'daily') return { ...item, title: '💧 Daily Insight' };
      if (item.id === 'weekly') return { ...item, title: '📅 Weekly Pulse' };
      if (item.id === 'monthly') return { ...item, title: '📆 Monthly Review' };
      return item;
    });
  }
);
