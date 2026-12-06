import type { ChangeKind } from "./engine/types";

export const ALERT_COPY: Record<ChangeKind, { title: string; tip: string }> = {
  head: { title: "고개가 기준보다 기울어진 상태가 계속되고 있어요", tip: "턱을 살짝 당기고 화면 정면을 바라봐 주세요." },
  shoulder: { title: "어깨 높이가 기준과 다른 상태가 계속되고 있어요", tip: "어깨 힘을 빼고 양쪽 높이를 맞춰 주세요." },
  torso: { title: "상체 위치가 기준에서 벗어난 상태가 계속되고 있어요", tip: "엉덩이를 등받이에 붙이고 허리를 세워 주세요." },
};

export function repeatLabel(repeatMs: number): string {
  // The presentation demo shortens the interval to seconds.
  return repeatMs >= 60000 ? `${Math.round(repeatMs / 60000)}분` : `${Math.round(repeatMs / 1000)}초`;
}

let current: Notification | null = null;

/**
 * 다른 창에서 작업 중이어도 보이도록 운영체제 알림(Windows 알림 창)을 띄운다.
 * 사용자가 닫을 때까지 화면에 남기고, 누르면 측정 화면으로 돌아온다.
 * 이 화면을 보고 있을 때는 페이지 안 팝업만 쓴다. 권한이 없으면 아무것도 하지 않는다.
 */
export function notifyCoach(index: number, kind: ChangeKind | null, repeatMs: number) {
  try {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    if (!document.hidden && document.hasFocus()) return;
    const copy = ALERT_COPY[kind ?? "head"];
    current?.close();
    current = new Notification(`목격자 W.I.T · ${index}차 자세 알림`, {
      body: `${copy.title}\n${copy.tip}\n계속 벗어나 있으면 ${repeatLabel(repeatMs)}마다 다시 알려 드려요.`,
      tag: "wit-coach",
      requireInteraction: true,
    });
    current.onclick = () => {
      window.focus();
      current?.close();
    };
  } catch {
    // Notifications are optional; the in-page popup still shows.
  }
}

/**
 * 진단용: delayMs 뒤에 무조건 운영체제 알림을 한 번 띄운다. 사용자가 그 사이 다른 탭·창으로 옮겨
 * 알림이 실제로 보이는지 확인한다. 결과(성공/실패 이유)를 돌려준다.
 */
export function sendTestNotification(delayMs: number): Promise<string> {
  return new Promise((resolve) => {
    window.setTimeout(() => {
      try {
        if (!("Notification" in window)) return resolve("이 브라우저는 알림을 지원하지 않아요.");
        if (Notification.permission !== "granted") return resolve(`알림 권한이 '${Notification.permission}' 상태예요.`);
        const n = new Notification("목격자 W.I.T · 테스트 알림", {
          body: "이 알림이 보이면 다른 창 알림이 정상이에요.",
          tag: "wit-test",
        });
        n.onshow = () => resolve("알림을 보냈어요. 화면 오른쪽 아래에 보였는지 확인해 주세요.");
        n.onerror = () => resolve("Chrome이 알림 표시를 거부했어요. Windows 알림 설정을 확인해 주세요.");
      } catch (e) {
        resolve(`알림을 만들지 못했어요: ${String(e)}`);
      }
    }, delayMs);
  });
}

/** 기준 자세로 돌아왔거나 측정을 마치면 남아 있는 알림을 닫는다. */
export function closeCoachNotification() {
  try {
    current?.close();
  } catch {
    // Already closed.
  }
  current = null;
}

/** 사용자 클릭 안에서 호출해야 브라우저가 권한 창을 띄운다. */
export function requestCoachNotificationPermission() {
  try {
    if ("Notification" in window && Notification.permission === "default") void Notification.requestPermission();
  } catch {
    // Ignore: the popup works without notification permission.
  }
}
