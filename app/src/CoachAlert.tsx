import { ALERT_COPY, repeatLabel } from "./coachNotify";
import type { ChangeKind } from "./engine/types";

/** 페이지 안 교정 팝업. 이탈이 popupFirstMs 지속되면 1차, 이후 popupRepeatMs마다 다시 뜬다. */
export function CoachAlert({ index, kind, repeatMs, onClose }: {
  index: number;
  kind: ChangeKind | null;
  repeatMs: number;
  onClose: () => void;
}) {
  const copy = ALERT_COPY[kind ?? "head"];
  return (
    <div className="coach-alert-backdrop" role="presentation">
      <div className="coach-alert" role="alertdialog" aria-modal="true" aria-labelledby="coach-alert-title">
        <div className="kicker">{index}차 자세 알림</div>
        <h2 id="coach-alert-title">{copy.title}</h2>
        <p>{copy.tip}</p>
        <p className="muted">
          기준 자세로 돌아오면 알림이 자동으로 닫힙니다. 계속 벗어나 있으면 {repeatLabel(repeatMs)}마다 다시 알려 드려요.
        </p>
        <button type="button" className="primary" onClick={onClose} autoFocus>
          확인했어요
        </button>
      </div>
    </div>
  );
}
