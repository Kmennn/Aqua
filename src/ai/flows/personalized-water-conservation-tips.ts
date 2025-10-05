'use server';

/**
 * @fileOverview A personalized water conservation tips AI agent.
 *
 * - getPersonalizedWaterConservationTips - A function that generates personalized water conservation tips.
 * - PersonalizedWaterConservationTipsInput - The input type for the getPersonalizedWaterConservationTips function.
 * - PersonalizedWaterConservationTipsOutput - The return type for the getPersonalizedWaterConservationTips function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const PersonalizedWaterConservationTipsInputSchema = z.object({
  dailyUsage: z.number().describe('The user\'s daily water usage in liters.'),
  dailyLimit: z.number().describe('The user\'s daily water consumption limit in liters.'),
  householdSize: z.number().describe('The number of people in the household.'),
  peakUsageTime: z.string().describe('The time of day when water usage is highest.'),
  leakDetected: z.boolean().describe('Whether a water leak has been detected.'),
});
export type PersonalizedWaterConservationTipsInput = z.infer<typeof PersonalizedWaterConservationTipsInputSchema>;

const PersonalizedWaterConservationTipsOutputSchema = z.array(
  z.object({
    title: z.string().describe('The title of the water conservation tip.'),
    description: z.string().describe('A detailed description of the water conservation tip.'),
    estimatedSavings: z.string().describe('An estimate of the water savings from implementing the tip.'),
  })
);
export type PersonalizedWaterConservationTipsOutput = z.infer<typeof PersonalizedWaterConservationTipsOutputSchema>;

export async function getPersonalizedWaterConservationTips(input: PersonalizedWaterConservationTipsInput): Promise<PersonalizedWaterConservationTipsOutput> {
  return personalizedWaterConservationTipsFlow(input);
}

const waterConservationTipsPrompt = ai.definePrompt({
  name: 'waterConservationTipsPrompt',
  input: {schema: PersonalizedWaterConservationTipsInputSchema},
  output: {schema: PersonalizedWaterConservationTipsOutputSchema},
  prompt: `You are an expert water conservation consultant. Analyze the provided water usage data and provide three actionable tips to help the homeowner reduce their water consumption. The tips should be specific, easy to implement, and include an estimate of potential water savings.

Consider the following information:

Daily Water Usage: {{{dailyUsage}}} liters
Daily Limit: {{{dailyLimit}}} liters
Household Size: {{{householdSize}}} people
Peak Usage Time: {{{peakUsageTime}}}
Leak Detected: {{{leakDetected}}}

Ensure the response is in JSON format, containing an array of three objects, each with a title, description, and estimatedSavings.
`,
});

const personalizedWaterConservationTipsFlow = ai.defineFlow(
  {
    name: 'personalizedWaterConservationTipsFlow',
    inputSchema: PersonalizedWaterConservationTipsInputSchema,
    outputSchema: PersonalizedWaterConservationTipsOutputSchema,
  },
  async input => {
    const {output} = await waterConservationTipsPrompt(input);
    return output!;
  }
);
