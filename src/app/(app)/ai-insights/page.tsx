import { Suspense } from 'react';
import { Lightbulb } from 'lucide-react';
import {
  AIInsightsContent,
  AIInsightsContentSkeleton,
} from '@/components/app/ai-insights/ai-insights-content';
import { getAITipsAction } from '@/lib/actions';
import { waterDataService } from '@/lib/data';

async function InsightsData() {
  const { leakDetected } = waterDataService.getAiInput();
  const tips = await getAITipsAction();
  return <AIInsightsContent tips={tips} leakDetected={leakDetected} />;
}

export default function AiInsightsPage() {
  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <Lightbulb className="h-8 w-8 text-primary" />
        <h1 className="text-3xl font-bold tracking-tight">AI Insights</h1>
      </div>

      <p className="text-muted-foreground">
        Based on your water usage patterns, our AI has generated these
        personalized tips to help you conserve water.
      </p>

      <Suspense fallback={<AIInsightsContentSkeleton />}>
        <InsightsData />
      </Suspense>
    </div>
  );
}
