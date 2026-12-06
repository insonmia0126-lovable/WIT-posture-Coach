export type AppState =
  | "ready"
  | "calibrating"
  | "in_range"
  | "change_detected"
  | "coaching"
  | "unavailable"
  | "paused";

export type ChangeKind = "head" | "shoulder" | "torso";
export type CameraPosition = "front" | "left" | "right";
export type PauseReason = "manual" | "hidden";

export type Point = { x: number; y: number; visibility: number };

export type PoseSample = {
  t: number;
  points: Point[];
  poseCount: number;
};

export type Metrics = {
  cameraPosition: CameraPosition;
  torsoScale: number;
  headTiltDeg: number;
  shoulderTiltDeg: number;
  torsoDx: number;
  torsoDy: number;
  /** 고개 숙임 지표: 눈이 귀보다 얼마나 내려왔는지. 귀가 안 보이면 NaN. */
  pitch: number;
  valid: boolean;
  reason: string;
};

export type Baseline = {
  cameraPosition: CameraPosition;
  torsoScale: number;
  headTiltDeg: number;
  shoulderTiltDeg: number;
  torsoDx: number;
  torsoDy: number;
  pitch: number;
};

export type CoachSettings = {
  cameraPosition: CameraPosition;
  calibrationMs: number;
  pauseWhenHidden: boolean;
  autoResumeOnReturn: boolean;
  smoothingMs: number;
  sustainMs: number;
  repeatAlertMs: number;
  recoveryMs: number;
  headEnterDeg: number;
  headExitDeg: number;
  shoulderEnterDeg: number;
  shoulderExitDeg: number;
  torsoEnter: number;
  torsoExit: number;
  /** 기준보다 이만큼 고개를 숙이면 화면 밖을 보는 중으로 보고 알림을 멈춘다. */
  lookDownEnter: number;
  /** 팝업 A (페이지 안): 이탈이 이 시간 지속되면 1차, 이후 popupRepeatMs마다 다시. */
  popupFirstMs: number;
  popupRepeatMs: number;
  /** 팝업 B (다른 창에서 작업 중일 때 운영체제 알림): 이탈 notifyFirstMs 후 1차, 이후 notifyRepeatMs마다. */
  notifyFirstMs: number;
  notifyRepeatMs: number;
  minVisibility: number;
  inferEveryMs: number;
  demoShortDurations: boolean;
};

export const DEFAULT_SETTINGS: CoachSettings = {
  cameraPosition: "front",
  calibrationMs: 7000,
  pauseWhenHidden: false,
  autoResumeOnReturn: true,
  smoothingMs: 120,
  sustainMs: 20000,
  repeatAlertMs: 180000,
  popupFirstMs: 30000,
  popupRepeatMs: 30000,
  notifyFirstMs: 60000,
  notifyRepeatMs: 180000,
  recoveryMs: 3000,
  headEnterDeg: 14,
  headExitDeg: 9,
  shoulderEnterDeg: 14,
  shoulderExitDeg: 9,
  torsoEnter: 0.22,
  torsoExit: 0.14,
  lookDownEnter: 0.45,
  minVisibility: 0.55,
  inferEveryMs: 80,
  demoShortDurations: false,
};

export const DEMO_SHORT_SETTINGS: Partial<CoachSettings> = {
  calibrationMs: 5000,
  sustainMs: 2500,
  recoveryMs: 1200,
  repeatAlertMs: 4000,
  demoShortDurations: true,
};

export type CoachEvent = {
  t: number;
  state: AppState;
  kind?: ChangeKind;
  message: string;
};

export type CoachSnapshot = {
  t: number;
  state: AppState;
  metrics: Metrics | null;
  baseline: Baseline | null;
  deltas: { head: number; shoulder: number; torso: number; pitch: number } | null;
  coachingCount: number;
  /** 세션 동안 띄운 팝업 수. 늘어나면 새 팝업을 띄운다. */
  popupCount: number;
  /** 이번 이탈 구간에서 몇 번째 팝업인지 (1차, 2차 …). */
  popupIndex: number;
  /** 팝업 B(운영체제 알림)의 세션 누적 횟수와 이번 이탈 구간의 차수. */
  notifyCount: number;
  notifyIndex: number;
  /** 고개만 숙여 화면 밖을 보는 중이라 알림을 멈춘 상태. */
  lookingDown: boolean;
  recoveryCount: number;
  meanRecoveryMs: number | null;
  message: string;
  changeKind: ChangeKind | null;
  validMs: number;
  unavailableMs: number;
  inRangeMs: number;
  sessionMs: number;
  pausedMs: number;
  pauseReason: PauseReason | null;
  calibrationStableMs: number;
  calibrationTargetMs: number;
  inferMs: number;
};
