import { useEffect, useRef } from 'react';

interface ResetConfirmModalProps {
  open: boolean;
  recordCount: number;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ResetConfirmModal({
  open,
  recordCount,
  onCancel,
  onConfirm,
}: ResetConfirmModalProps) {
  const cancelBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    cancelBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1411]/45 p-4"
      role="presentation"
      onClick={onCancel}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reset-modal-title"
        className="animate-settle-pop w-full max-w-sm rounded-xl border border-[#DCE3DE] bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3
          id="reset-modal-title"
          className="text-lg font-bold text-[#0E1411]"
        >
          랭킹을 초기화할까요?
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[#525E58]">
          저장된 {recordCount}건의 랭킹 기록이 모두 삭제되며, 이전에 도전했던
          이름으로도 다시 1회씩 플레이할 수 있습니다.
        </p>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            ref={cancelBtnRef}
            type="button"
            onClick={onCancel}
            className="min-h-[42px] rounded-lg border border-[#DCE3DE] bg-white px-4 py-2 text-sm font-medium text-[#0E1411] hover:bg-[#F5F7F5] transition-colors whitespace-nowrap shrink-0"
          >
            취소
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-[42px] rounded-lg bg-[#C83232] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B22B2B] transition-colors whitespace-nowrap shrink-0"
          >
            모두 삭제
          </button>
        </div>
      </div>
    </div>
  );
}
