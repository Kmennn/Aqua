'use client';

interface WaterDropletGaugeProps {
  current: number;
  limit: number;
}

export default function WaterDropletGauge({
  current,
  limit
}: WaterDropletGaugeProps) {
  const percentage = limit > 0 ? (current / limit) * 100 : 0;
  const clampedPercentage = Math.min(Math.max(percentage, 0), 100);

  // SVG path for a more stylized droplet
  const dropletPath = "M50 0 C 10 50, 10 100, 50 150 C 90 100, 90 50, 50 0 Z";

  return (
    <div className="relative w-28 h-40" title={`${clampedPercentage.toFixed(0)}% of daily limit`}>
      <svg
        viewBox="0 0 100 150"
        className="w-full h-full"
      >
        <defs>
          <linearGradient id="waterFill" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" style={{stopColor: "white", stopOpacity: 0.8}} />
            <stop offset="100%" style={{stopColor: "white", stopOpacity: 0.3}} />
          </linearGradient>
          <clipPath id="dropletClip">
            <path d={dropletPath} />
          </clipPath>
        </defs>
        
        {/* The water inside */}
        <g clipPath="url(#dropletClip)">
           <rect
            x="0"
            y={150 - (clampedPercentage/100 * 150)}
            width="100"
            height={clampedPercentage/100 * 150}
            fill="url(#waterFill)"
            className="transition-all duration-700 ease-in-out"
          />
        </g>
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-3xl font-bold text-white drop-shadow-md">
          {clampedPercentage.toFixed(0)}%
        </span>
      </div>
    </div>
  );
}
