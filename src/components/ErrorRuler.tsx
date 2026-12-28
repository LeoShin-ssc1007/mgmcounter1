import {
  type AccuracyGradeKey,
  getErrorRulerPercent,
} from '../game/rules';

interface ErrorRulerProps {
  errorMs: number;
  rangeMs: number;
  targetLabel: string;
  gradeKey: AccuracyGradeKey;
}

export function ErrorRuler({
  errorMs,
  rangeMs,
  targetLabel,
  gradeKey,
}: ErrorRulerProps) {
  const markerPercent = getErrorRulerPercent(errorMs, rangeMs);
  const rangeSec = (rangeMs / 1000).toFixed(1);
  const halfSec = (rangeMs / 2000).toFixed(1);

  const markerColor =
    gradeKey === 'perfect'
      ? 'bg-[#00A831]'
      : gradeKey === 'great'
        ? 'bg-[#C48912]'
        : 'bg-[#C83232]';

  const isClamped = Math.abs(errorMs) > rangeMs;

  return (
    <div className="w-full" data-testid="error-ruler">
      <div className="flex items-center justify-between text-xs text-[#525E58] tabular-nums">
        <span>빠름 (-{rangeSec}초)</span>
        <span className="font-semibold text-[#0E1411]">목표 {targetLabel}</span>
        <span>느림 (+{rangeSec}초)</span>
      </div>

      <div className="relative mt-2.5 h-8 w-full">
        {/* Track baseline */}
        <div className="absolute top-1/2 left-0 right-0 h-[2px] -translate-y-1/2 bg-[#DCE3DE]" />

        {/* Sweet spot center zone (+/- 30ms highlight) */}
        <div
          className="absolute top-1/2 left-1/2 h-3 -translate-x-1/2 -translate-y-1/2 bg-[#00CD3C]/25"
          style={{ width: `${Math.max(4, (60 / (rangeMs * 2)) * 100)}%` }}
        />

        {/* Quarter & Center ticks */}
        <div className="absolute top-1/2 left-[25%] h-2.5 w-[1px] -translate-y-1/2 bg-[#BAC6BE]" />
        <div className="absolute top-1/2 left-1/2 h-5 w-[2px] -translate-x-1/2 -translate-y-1/2 bg-[#00A831]" />
        <div className="absolute top-1/2 left-[75%] h-2.5 w-[1px] -translate-y-1/2 bg-[#BAC6BE]" />

        {/* Player Stop Pin */}
        <div
          className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 transition-[left] duration-200"
          style={{ left: `${markerPercent}%` }}
        >
          <div
            className={`h-4 w-4 rounded-full border-2 border-white shadow-sm ${markerColor}`}
          />
        </div>
      </div>

      <div className="mt-1 flex items-center justify-between text-[11px] text-[#6B7871] tabular-nums">
        <span>-{halfSec}초</span>
        <span>{isClamped ? '표시 범위 초과' : '정중앙이 가장 높은 순위'}</span>
        <span>+{halfSec}초</span>
      </div>
    </div>
  );
}
