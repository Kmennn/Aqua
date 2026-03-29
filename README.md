# AquaHome - Smart Water Monitoring Dashboard

AquaHome is a Next.js application for monitoring household water usage in near real time, visualizing historical consumption, and generating AI-powered conservation insights.

The app combines:
- Firebase Realtime Database for live telemetry
- Genkit + Gemini for AI summaries and tips
- A dashboard-first UX built with React, Tailwind CSS, and Radix UI components

## What This Project Does

1. Reads flow sensor data from Firebase Realtime Database.
2. Displays live flow rate and consumption summaries.
3. Builds daily/weekly/monthly analytics from historical logs.
4. Detects potential leak conditions from high continuous flow.
5. Generates personalized conservation recommendations with Gemini.
6. Stores user profile and settings locally in the browser.

## Key Features

- Real-time flow card with live LPM updates
- Daily gauge against a configurable usage limit
- Stats cards for yesterday, weekly average, and monthly total
- Historical chart with Day / Week / Month modes
- Peak usage analysis (morning/evening windows)
- Weekly comparison (current week vs previous week)
- AI Insights page with three generated insights (daily/weekly/monthly)
- AI Tips action with fallback mock tips when model/API fails
- Settings page for limits, household size, and notification preferences
- Alert generation for leak and usage threshold conditions

## Tech Stack

- Framework: Next.js 15 (App Router)
- Language: TypeScript
- UI: React 18, Tailwind CSS, Radix UI, Lucide icons
- Charts: Recharts
- Forms/Validation: React Hook Form + Zod
- Backend services: Firebase (Auth + Realtime Database)
- AI orchestration: Genkit
- LLM provider: Google Gemini (`googleai/gemini-2.0-flash`)

## Runtime Architecture

### Frontend

- `src/app/login` provides a UI-only sign-in/create-account experience.
- `src/app/(app)` contains authenticated-style pages:
	- `dashboard`
	- `analytics`
	- `ai-insights`
	- `settings`
- `src/components/app/**` contains feature-specific UI blocks.
- `src/components/ui/**` contains shared primitive UI components.

### Data and State

- Live flow rate is read from Realtime Database path: `FlowSensor/FlowRate`.
- Historical usage and derived metrics are read from: `FlowLogs`.
- User profile/settings are stored in `localStorage` via `waterDataService`.
- Lightweight event emitter in `src/lib/data.ts` synchronizes profile/settings changes across components.

### AI Layer

Genkit flows live in `src/ai/flows`:

- `historical-water-data.ts`
	- Computes chart data (Day/Week/Month)
	- Computes usage stats (`today`, `yesterday`, `weeklyAverage`, `monthlyTotal`)
	- Computes peak windows and week-over-week totals
- `usage-insights.ts`
	- Converts usage statistics into three AI insights
	- Adds status context (`below limit`, `near limit`, `above limit`) before prompting
- `personalized-water-conservation-tips.ts`
	- Generates 3 actionable water-saving recommendations

Server actions in `src/lib/actions.ts` call these flows and include safe fallbacks for degraded AI/API states.

## Project Structure

```text
.
|- src/
|  |- app/                    # Routes and layouts (Next.js App Router)
|  |- ai/                     # Genkit setup + flows
|  |- components/
|  |  |- app/                 # Feature components (dashboard, analytics, etc.)
|  |  |- ui/                  # Shared UI primitives
|  |- firebase/               # Firebase initialization/providers/errors
|  |- hooks/                  # Reusable hooks
|  |- lib/                    # Actions, data service, utilities, shared types
|- docs/
|  |- blueprint.md            # Product blueprint and style direction
|  |- backend.json            # Entity/auth design reference
|- apphosting.yaml            # Firebase App Hosting runtime config
|- firestore.rules            # Not used (project uses Realtime Database)
```

## Realtime Database Assumptions

The app expects data under:

- `FlowSensor/FlowRate` (number; liters per minute)
- `FlowLogs/<YYYY-MM-DD>/<HH-mm-ss>/TotalVolume` (cumulative total volume)

Example:

```json
{
	"FlowSensor": {
		"FlowRate": 1.47
	},
	"FlowLogs": {
		"2026-03-29": {
			"07-00-00": { "TotalVolume": 1120.5 },
			"07-15-00": { "TotalVolume": 1125.9 },
			"08-00-00": { "TotalVolume": 1136.2 }
		}
	}
}
```

Notes:
- Most analytics are based on cumulative `TotalVolume` deltas.
- Leak detection currently uses a simple threshold (`FlowRate > 2.0`).

## Local Development

### Prerequisites

- Node.js 20+ recommended
- npm 10+ recommended
- Gemini API key (`GEMINI_API_KEY`)

### 1) Install dependencies

```bash
npm install
```

### 2) Configure environment

Create `.env` in the project root:

```env
GEMINI_API_KEY=your_gemini_api_key_here
```

### 3) Start Next.js app

```bash
npm run dev
```

Default local URL:
- `http://localhost:9002`

### 4) Start Genkit dev runner (optional but recommended when iterating AI flows)

```bash
npm run genkit:dev
```

For watch mode:

```bash
npm run genkit:watch
```

Run Next.js and Genkit in separate terminals during AI development.

## Available Scripts

- `npm run dev` - Start Next.js dev server (Turbopack) on port 9002
- `npm run build` - Production build
- `npm run start` - Start production server
- `npm run lint` - Run Next lint
- `npm run typecheck` - Run TypeScript checks (`tsc --noEmit`)
- `npm run genkit:dev` - Start Genkit with `src/ai/dev.ts`
- `npm run genkit:watch` - Start Genkit in watch mode

## Configuration Notes

- `next.config.ts` currently ignores TypeScript and ESLint build errors (`ignoreBuildErrors`, `ignoreDuringBuilds`).
- Image remote patterns allow:
	- `placehold.co`
	- `images.unsplash.com`
	- `picsum.photos`
- Tailwind theme tokens and global styles are defined in `src/app/globals.css` and `tailwind.config.ts`.

## Authentication and Security

Current login is UX-simulated:
- The login/create-account screen updates local profile state and redirects.
- It does not enforce backend authorization for page access.

Firebase notes:
- `src/firebase/config.ts` includes explicit Firebase client config.
- `src/firebase/index.ts` attempts Firebase App Hosting auto-init first, then falls back to static config.
- `firestore.rules` is intentionally unused in this app (Realtime Database is used instead).

If you plan to ship beyond prototype stage, add:
- Real Firebase Auth gate checks in routing/layouts
- Realtime Database security rules
- Server-side authorization where needed

## Deployment

This project includes Firebase App Hosting config:
- `apphosting.yaml` (currently `maxInstances: 1`)

Typical deployment path:

1. Build app (`npm run build`)
2. Connect repository to Firebase App Hosting
3. Set runtime secrets/env vars (especially `GEMINI_API_KEY`)
4. Configure Realtime Database rules and production Firebase project settings

## Known Limitations

- Simulated login flow (not production auth)
- Leak detection uses a fixed threshold heuristic
- Some insight/tips depend on availability and quality of incoming telemetry
- Historical logic assumes consistent cumulative volume semantics
- Build config currently allows lint/type issues to pass during production build

## Troubleshooting

### AI features are not working

- Ensure `.env` exists and contains `GEMINI_API_KEY`.
- Verify the key is valid and has access to Gemini models.
- Start Genkit runner when iterating flows (`npm run genkit:dev`).

### Dashboard shows no usage data

- Verify Realtime Database contains `FlowSensor/FlowRate` and `FlowLogs`.
- Confirm date keys follow `YYYY-MM-DD` format.
- Confirm time keys follow `HH-mm-ss` format when using nested logs.

### Build succeeds despite type/lint problems

- This is expected with current Next.js config.
- Run `npm run typecheck` and `npm run lint` explicitly in CI for stricter quality gates.

## Suggested Next Improvements

1. Replace simulated login with real Firebase Auth (email/password or provider auth).
2. Add route guards and SSR-safe auth/session handling.
3. Add Realtime Database rules and deployment-safe environment management.
4. Add tests for analytics helpers and server actions.
5. Remove build-time lint/type bypass once quality gates are stable.

## License

No explicit license file is currently present in this repository. Add a `LICENSE` file before public distribution.
