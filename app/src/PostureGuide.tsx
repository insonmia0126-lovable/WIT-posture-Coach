import { useState } from "react";
import { isGuideComplete, POSTURE_GUIDE_ITEMS } from "./postureGuideItems";

/** 기준 등록 직전에 바른 자세를 점검하게 하는 패널. 모든 항목을 확인해야 등록을 시작한다. */
export function PostureGuide({ canStart, onStart, onCancel }: {
  canStart: boolean;
  onStart: () => void;
  onCancel: () => void;
}) {
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const complete = isGuideComplete(checked);

  return (
    <section className="card posture-guide" aria-label="바른 자세 등록 가이드">
      <div className="kicker">기준 등록 전 확인</div>
      <h3>바른 자세로 앉은 뒤 기준을 등록하세요</h3>
      <p className="muted">
        지금 앉은 자세가 그대로 개인 기준이 됩니다. 아래 항목을 하나씩 맞춘 뒤 체크해 주세요.
      </p>
      <div className="posture-guide-body">
        <GoodPostureFigure />
        <ul className="posture-guide-list">
          {POSTURE_GUIDE_ITEMS.map((item) => (
            <li key={item.id}>
              <label>
                <input
                  type="checkbox"
                  checked={checked[item.id] === true}
                  onChange={(e) => setChecked({ ...checked, [item.id]: e.target.checked })}
                />
                <span>
                  <strong>{item.title}</strong>
                  <small>{item.detail}</small>
                </span>
              </label>
            </li>
          ))}
        </ul>
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        <button type="button" className="primary" disabled={!complete || !canStart} onClick={onStart}>
          이 자세로 기준 등록
        </button>
        <button type="button" onClick={onCancel}>취소</button>
        {!complete && <span className="muted">모든 항목을 확인하면 등록할 수 있어요.</span>}
        {complete && !canStart && <span className="muted">얼굴과 양쪽 어깨가 인식되면 등록할 수 있어요.</span>}
      </div>
      <p className="muted posture-guide-note">
        일반적인 사무 작업 자세 권고를 정리한 안내이며 의료 기준이 아닙니다. 앱은 이 항목을 직접 판정하지 않습니다.
      </p>
    </section>
  );
}

/** 옆에서 본 바른 앉은 자세: 귀·어깨·엉덩이가 한 줄, 화면은 눈높이. */
function GoodPostureFigure() {
  return (
    <svg className="posture-figure" viewBox="0 0 230 194" role="img" aria-label="옆에서 본 바른 앉은 자세 예시">
      <g fill="none" stroke="var(--navy)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        {/* 의자 */}
        <path d="M34 50 L38 116 L98 116 M66 116 L66 168 M46 168 L86 168" stroke="var(--navy-soft)" />
        {/* 책상과 화면 */}
        <path d="M108 94 L214 94 M204 94 L204 168" stroke="var(--navy-soft)" />
        <path d="M176 94 L176 74" stroke="var(--navy-soft)" />
        <rect x="170" y="22" width="9" height="52" rx="2" stroke="var(--navy-soft)" />
        {/* 사람 */}
        <circle cx="62" cy="34" r="13" />
        <path d="M58 48 L56 60 L54 110" />
        <path d="M54 110 L108 110 L108 164 L122 164" />
        <path d="M57 64 L70 96 L112 92" />
      </g>
      {/* 귀–어깨–엉덩이 정렬선 */}
      <path d="M56 22 L54 124" stroke="var(--green)" strokeWidth="2" strokeDasharray="4 4" />
      <circle cx="56" cy="36" r="3" fill="var(--green)" />
      <circle cx="56" cy="62" r="3" fill="var(--green)" />
      <circle cx="54" cy="110" r="3" fill="var(--green)" />
      {/* 시선: 화면 위쪽 */}
      <path d="M72 32 L168 30" stroke="var(--green)" strokeWidth="1.5" strokeDasharray="3 4" />
      <text x="78" y="22" fontSize="11" fontWeight="600" fill="var(--green)">화면 위 ≈ 눈높이</text>
      <text x="8" y="186" fontSize="11" fontWeight="600" fill="var(--green)">귀·어깨·엉덩이 한 줄</text>
    </svg>
  );
}
