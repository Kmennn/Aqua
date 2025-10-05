'use client';

interface WaterDropletGaugeProps {
  percentage: number;
}

export default function WaterDropletGauge({
  percentage,
}: WaterDropletGaugeProps) {
  const clampedPercentage = Math.min(Math.max(percentage, 0), 100);
  const fillHeight = (clampedPercentage / 100) * 150;

  return (
    <div className="relative w-32 h-48" title={`${clampedPercentage.toFixed(0)}% of daily goal`}>
      <svg
        viewBox="0 0 100 150"
        className="w-full h-full"
        style={{ filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.1))' }}
      >
        <defs>
          <clipPath id="dropletClip">
            <path
              d="M50 0 C10 50, 10 100, 50 150 C90 100, 90 50, 50 0 Z"
            />
          </clipPath>
        </defs>
        
        {/* Background of the droplet */}
        <path
          d="M50 0 C10 50, 10 100, 50 150 C90 100, 90 50, 50 0 Z"
          className="fill-gray-200"
        />

        {/* The "water" fill */}
        <g clipPath="url(#dropletClip)">
          <rect
            x="0"
            y={150 - fillHeight}
            width="100"
            height={fillHeight}
            className="fill-primary transition-all duration-700 ease-in-out"
          />
        </g>
        
        {/* Outline of the droplet */}
        <path
          d="M50 0 C10 50, 10 100, 50 150 C90 100, 90 50, 50 0 Z"
          className="fill-none stroke-border stroke-2"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-2xl font-bold text-foreground">
          {clampedPercentage.toFixed(0)}%
        </span>
      </div>
    </div>
  );
}
