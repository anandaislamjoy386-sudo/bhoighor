import React, { useMemo } from 'react';
import { encodeCode128B } from '../utils/barcode';

interface BarcodeSvgProps {
  value: string;
  height?: number;
  showLabel?: boolean;
  className?: string;
}

export const BarcodeSvg: React.FC<BarcodeSvgProps> = ({
  value,
  height = 48,
  showLabel = true,
  className = '',
}) => {
  const { bars, totalWidth } = useMemo(() => {
    const bits = encodeCode128B(value);
    const quiet = 8;
    const rects: { x: number; w: number }[] = [];
    let i = 0;
    while (i < bits.length) {
      if (bits[i] === '1') {
        const start = i;
        while (i < bits.length && bits[i] === '1') i++;
        rects.push({ x: quiet + start, w: i - start });
      } else {
        i++;
      }
    }
    return { bars: rects, totalWidth: bits.length + quiet * 2 };
  }, [value]);

  return (
    <div className={`inline-flex flex-col items-center bg-white px-2.5 py-1.5 rounded border border-slate-200 ${className}`}>
      <svg
        viewBox={`0 0 ${totalWidth} ${height}`}
        className="w-full h-auto max-w-[240px]"
        role="img"
        aria-label={`বারকোড ${value}`}
        preserveAspectRatio="none"
      >
        <rect x={0} y={0} width={totalWidth} height={height} fill="#FFFFFF" />
        {bars.map((bar, idx) => (
          <rect
            key={idx}
            x={bar.x}
            y={0}
            width={bar.w}
            height={height}
            fill="#0F172A"
          />
        ))}
      </svg>
      {showLabel && (
        <span className="mt-1 font-mono text-[11px] font-bold tracking-wider text-slate-900">
          {value}
        </span>
      )}
    </div>
  );
};
