import { useState } from "react";
import { sendTestNotification } from "./coachNotify";

function currentPermission(): NotificationPermission | "unsupported" {
  try {
    return "Notification" in window ? Notification.permission : "unsupported";
  } catch {
    return "unsupported";
  }
}

/**
 * 다른 창에서 작업 중일 때 뜨는 알림(팝업 B)의 상태를 보여 준다.
 * 꺼져 있으면 허용을 요청하고, 켜져 있으면 5초 뒤 테스트 알림으로 실제 표시를 확인하게 한다.
 */
export function NotifyHint() {
  const [permission, setPermission] = useState(currentPermission);
  const [testResult, setTestResult] = useState("");
  if (permission === "granted") {
    return (
      <div className="notice notify-ok" role="status">
        다른 창 알림 켜짐.{" "}
        <button type="button" onClick={() => {
          setTestResult("5초 안에 다른 탭이나 창으로 옮겨 보세요…");
          void sendTestNotification(5000).then(setTestResult);
        }}>
          5초 뒤 테스트 알림
        </button>
        {testResult && <span className="muted"> {testResult}</span>}
      </div>
    );
  }
  return (
    <div className="notice notify-hint" role="status">
      {permission === "default" && (
        <>
          다른 창에서 작업 중일 때 받을 자세 알림이 아직 꺼져 있어요.{" "}
          <button type="button" onClick={() => {
            void Notification.requestPermission().then(setPermission).catch(() => setPermission(currentPermission()));
          }}>
            알림 허용
          </button>
        </>
      )}
      {permission === "denied" && "Chrome에서 이 사이트의 알림이 차단되어 있어요. 주소창 왼쪽 아이콘 → 사이트 설정 → 알림을 허용으로 바꾼 뒤 새로고침해 주세요."}
      {permission === "unsupported" && "이 브라우저는 다른 창 알림을 지원하지 않아요. 페이지 안 팝업만 표시됩니다."}
    </div>
  );
}
