'use client';

interface RealTimeFlowProps {
  flow: number;
}

export default function RealTimeFlow({ flow }: RealTimeFlowProps) {
  return (
    <div className="flex items-baseline gap-2">
      <span className="text-6xl font-bold tracking-tighter tabular-nums">
        {typeof flow === 'number' ? flow.toFixed(2) : '0.00'}
      </span>
      <span className="text-2xl text-blue-100">LPM</span>
    </div>
  );
}
