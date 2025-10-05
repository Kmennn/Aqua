import { AlertTriangle, Lightbulb } from 'lucide-react';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/components/ui/alert';
import { InsightsGrid } from '@/components/app/ai-insights/insights-grid';
import { waterDataService } from '@/lib/data';
import { getAITipsAction } from '@/lib/actions';

export default async function AiInsightsPage() {
  const { leakDetected } = waterDataService.getAiInput();
  const tips = await getAITipsAction();

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <Lightbulb className="h-8 w-8 text-primary" />
        <h1 className="text-3xl font-bold tracking-tight">AI Insights</h1>
      </div>

      {leakDetected && (
        <Alert variant="destructive" className="animate-pulse">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle className="text-lg font-bold">
            Critical Alert: Potential Leak Detected!
          </AlertTitle>
          <AlertDescription>
            Our system has detected a continuous water flow, which strongly
            indicates a leak in your home. We recommend you inspect faucets,
            toilets, and pipes immediately. The tips below may provide further guidance.
          </AlertDescription>
        </Alert>
      )}

      <p className="text-muted-foreground">
        Based on your water usage patterns, our AI has generated these personalized tips to help you conserve water.
      </p>

      <InsightsGrid tips={tips} />
    </div>
  );
}
