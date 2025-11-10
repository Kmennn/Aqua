import 'dotenv/config';
import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

// ✅ Load the Gemini API key from .env
if (!process.env.GEMINI_API_KEY) {
  console.error('❌ Missing GEMINI_API_KEY in .env file');
  throw new Error('Please add GEMINI_API_KEY to your .env file.');
}

// ✅ Configure Genkit with Google Gemini plugin
export const ai = genkit({
  plugins: [
    googleAI({
      apiKey: process.env.GEMINI_API_KEY, // use your environment key
    }),
  ],
  model: 'googleai/gemini-2.0-flash', // you can use gemini-2.0-flash or 1.5-pro
});
