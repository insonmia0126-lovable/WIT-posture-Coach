import { describe, expect, it } from "vitest";
import { CoachEngine } from "./coach";
import { DEFAULT_SETTINGS, type CoachSettings, type Point } from "./types";
import { POSTURE_PRESETS } from "../settings";

const S: CoachSettings = {
  ...DEFAULT_SETTINGS,
  calibrationMs: 5000,
  sustainMs: 10000,
  recoveryMs: 3000,
  repeatAlertMs: 30000,
  popupFirstMs: 15000,
  popupRepeatMs: 20000,
  notifyFirstMs: 25000,
  notifyRepeatMs: 40000,
};
import { LM } from "./metrics";

function pose(t: number, opts?: { headDeg?: number; shoulderDeg?: number; torsoOffset?: number; lookDown?: number; earVis?: number; vis?: number; extra?: boolean }): {
  t: number;
  points: Point[];
  poseCount: number;
} {
  const head = ((opts?.headDeg ?? 0) * Math.PI) / 180;
  const vis = opts?.vis ?? 1;
  const pts: Point[] = Array.from({ length: 17 }, () => ({ x: 0.5, y: 0.5, visibility: vis }));
  pts[LM.NOSE] = { x: 0.5, y: 0.32, visibility: vis };
  pts[LM.LEFT_EYE] = { x: 0.44, y: 0.3, visibility: vis };
  pts[LM.RIGHT_EYE] = {
    x: 0.44 + Math.cos(head) * 0.12,
    y: 0.3 + Math.sin(head) * 0.12,
    visibility: vis,
  };
  pts[LM.LEFT_SHOULDER] = { x: 0.35, y: 0.5, visibility: vis };
  pts[LM.RIGHT_SHOULDER] = { x: 0.65, y: 0.5, visibility: vis };
  if (opts?.shoulderDeg) {
    const shoulder = (opts.shoulderDeg * Math.PI) / 180;
    pts[LM.LEFT_SHOULDER] = { x: 0.5 - Math.cos(shoulder) * 0.15, y: 0.5 - Math.sin(shoulder) * 0.15, visibility: vis };
    pts[LM.RIGHT_SHOULDER] = { x: 0.5 + Math.cos(shoulder) * 0.15, y: 0.5 + Math.sin(shoulder) * 0.15, visibility: vis };
  }
  // Ears sit just below eye level and move with the head when the whole upper body shifts.
  const earVis = opts?.earVis ?? vis;
  pts[LM.LEFT_EAR] = { x: 0.38, y: 0.31, visibility: earVis };
  pts[LM.RIGHT_EAR] = { x: 0.62, y: 0.31, visibility: earVis };
  for (const index of [LM.NOSE, LM.LEFT_EYE, LM.RIGHT_EYE, LM.LEFT_EAR, LM.RIGHT_EAR]) {
    pts[index].y += (opts?.torsoOffset ?? 0) * 0.3;
  }
  // Looking down: eyes and nose drop below the ears, measured in eye widths (0.12).
  for (const index of [LM.NOSE, LM.LEFT_EYE, LM.RIGHT_EYE]) {
    pts[index].y += (opts?.lookDown ?? 0) * 0.12;
  }
  return { t, points: pts, poseCount: opts?.extra ? 2 : 1 };
}

function hold(eng: CoachEngine, t0: number, ms: number, sample: (t: number) => ReturnType<typeof pose>, step = 100) {
  let t = t0;
  let snap = eng.snapshot(t);
  const end = t0 + ms;
  while (t <= end) {
    snap = eng.feed(sample(t));
    t += step;
  }
  return { snap, t: t - step };
}

describe("CoachEngine", () => {
  it.each([
    { headDeg: 10 }, { shoulderDeg: 10 }, { torsoOffset: 0.16 },
  ])("permits everyday movement previously outside the original band: %j", (movement) => {
    const original = POSTURE_PRESETS.find((preset) => preset.id === "original")!;
    for (const [settings, expected] of [[S, "in_range"], [{ ...S, ...original.values }, "change_detected"]] as const) {
      const eng = new CoachEngine(settings);
      eng.startSession(0);
      eng.beginCalibration(0);
      hold(eng, 0, 5000, (t) => pose(t));
      expect(hold(eng, 5100, 800, (t) => pose(t, movement)).snap.state).toBe(expected);
    }
  });

  it.each([
    { headDeg: 20 }, { shoulderDeg: 20 }, { torsoOffset: 0.35 },
  ])("still coaches large sustained changes: %j", (movement) => {
    const eng = new CoachEngine(S);
    eng.startSession(0);
    eng.beginCalibration(0);
    hold(eng, 0, 5000, (t) => pose(t));
    const { snap } = hold(eng, 5100, 10500, (t) => pose(t, movement));
    expect(snap.state).toBe("coaching");
    expect(snap.coachingCount).toBe(1);
  });

  it("recovers without forcing the user back to the old narrow band", () => {
    const eng = new CoachEngine(S);
    eng.startSession(0);
    eng.beginCalibration(0);
    hold(eng, 0, 5000, (t) => pose(t));
    hold(eng, 5100, 10500, (t) => pose(t, { headDeg: 20 }));
    const { snap } = hold(eng, 15700, 3500, (t) => pose(t, { headDeg: 7 }));
    expect(snap.state).toBe("in_range");
    expect(snap.recoveryCount).toBe(1);
  });

  it("clears old measurements and pause state when starting again", () => {
    const eng = new CoachEngine(S);
    eng.startSession(0);
    eng.beginCalibration(0);
    hold(eng, 0, 5000, (t) => pose(t));
    hold(eng, 5100, 10500, (t) => pose(t, { headDeg: 20 }));
    eng.pause(16000);
    const snap = eng.startSession(0);
    expect(snap.state).toBe("ready");
    expect(snap.metrics).toBeNull();
    expect(snap.deltas).toBeNull();
    expect(snap.baseline).toBeNull();
    expect(snap.changeKind).toBeNull();
    expect(eng.pausedAt).toBeNull();
    eng.beginCalibration(0);
    expect(hold(eng, 0, 5000, (t) => pose(t)).snap.state).toBe("in_range");
  });

  it("registers a baseline after 5s of valid frames", () => {
    const eng = new CoachEngine(S);
    eng.startSession(0);
    eng.beginCalibration(0);
    const { snap } = hold(eng, 0, 5000, (t) => pose(t));
    expect(snap.state).toBe("in_range");
    expect(snap.baseline).not.toBeNull();
  });

  it("does not coach a 1s head dip", () => {
    const eng = new CoachEngine(S);
    eng.startSession(0);
    eng.beginCalibration(0);
    let { t } = hold(eng, 0, 5000, (x) => pose(x));
    t += 100;
    const brief = hold(eng, t, 1000, (x) => pose(x, { headDeg: 20 }));
    expect(eng.coachingCount).toBe(0);
    expect(brief.snap.state).not.toBe("coaching");
  });

  it("coaches after sustained change of 10s", () => {
    const eng = new CoachEngine(S);
    eng.startSession(0);
    eng.beginCalibration(0);
    let { t } = hold(eng, 0, 5000, (x) => pose(x));
    const long = hold(eng, t + 100, 10500, (x) => pose(x, { headDeg: 20 }));
    expect(long.snap.state).toBe("coaching");
    expect(eng.coachingCount).toBe(1);
  });

  it("confirms recovery after 3s in range", () => {
    const eng = new CoachEngine(S);
    eng.startSession(0);
    eng.beginCalibration(0);
    let { t } = hold(eng, 0, 5000, (x) => pose(x));
    ({ t } = hold(eng, t + 100, 10500, (x) => pose(x, { headDeg: 20 })));
    expect(eng.coachingCount).toBe(1);
    const rec = hold(eng, t + 100, 3500, (x) => pose(x, { headDeg: 0 }));
    expect(rec.snap.state).toBe("in_range");
    expect(eng.recoveryCount).toBe(1);
    expect(rec.snap.meanRecoveryMs).not.toBeNull();
  });

  it("treats occlusion as unavailable, not in-range", () => {
    const eng = new CoachEngine(S);
    eng.startSession(0);
    eng.beginCalibration(0);
    let { t } = hold(eng, 0, 5000, (x) => pose(x));
    const occ = hold(eng, t + 100, 400, (x) => pose(x, { vis: 0.1 }));
    expect(occ.snap.state).toBe("unavailable");
    expect(occ.snap.inRangeMs).toBeLessThan(occ.snap.validMs + 1);
  });

  it("pause does not accumulate sustain time", () => {
    const eng = new CoachEngine(S);
    eng.startSession(0);
    eng.beginCalibration(0);
    let { t } = hold(eng, 0, 5000, (x) => pose(x));
    ({ t } = hold(eng, t + 100, 4000, (x) => pose(x, { headDeg: 20 })));
    eng.pause(t + 50);
    hold(eng, t + 100, 8000, (x) => pose(x, { headDeg: 20 }));
    expect(eng.coachingCount).toBe(0);
    expect(eng.state).toBe("paused");
  });

  function calibrated() {
    const eng = new CoachEngine(S);
    eng.startSession(0);
    eng.beginCalibration(0);
    const { t } = hold(eng, 0, 5000, (x) => pose(x));
    return { eng, t };
  }

  it("does not alert while only the head is lowered to look away from the screen", () => {
    const { eng, t } = calibrated();
    const { snap } = hold(eng, t + 100, S.sustainMs * 3, (x) => pose(x, { lookDown: 0.7 }));
    expect(snap.deltas!.torso).toBeGreaterThanOrEqual(S.torsoEnter);
    expect(snap.lookingDown).toBe(true);
    expect(eng.coachingCount).toBe(0);
  });

  it("keeps the look-down exception off when the ears are not visible", () => {
    const eng = new CoachEngine(S);
    eng.startSession(0);
    eng.beginCalibration(0);
    let { t } = hold(eng, 0, 5000, (x) => pose(x, { earVis: 0.1 }));
    ({ t } = hold(eng, t + 100, S.sustainMs + 1000, (x) => pose(x, { lookDown: 0.7, earVis: 0.1 })));
    expect(eng.coachingCount).toBe(1);
  });

  it("still alerts when the head is lowered together with a shoulder tilt", () => {
    const { eng, t } = calibrated();
    hold(eng, t + 100, S.sustainMs + 1000, (x) => pose(x, { lookDown: 0.7, shoulderDeg: 20 }));
    expect(eng.coachingCount).toBe(1);
  });

  it("pauses the sustain timer while looking down instead of resetting it", () => {
    const { eng, t: t0 } = calibrated();
    let { t } = hold(eng, t0 + 100, 6000, (x) => pose(x, { headDeg: 20 }));
    ({ t } = hold(eng, t + 100, 20000, (x) => pose(x, { lookDown: 0.7 })));
    expect(eng.coachingCount).toBe(0);
    ({ t } = hold(eng, t + 100, 3000, (x) => pose(x, { headDeg: 20 })));
    expect(eng.coachingCount).toBe(0);
    hold(eng, t + 100, 1500, (x) => pose(x, { headDeg: 20 }));
    expect(eng.coachingCount).toBe(1);
  });

  it("keeps the in-page alert at sustainMs and adds popups at popupFirstMs, then every popupRepeatMs", () => {
    const { eng, t: t0 } = calibrated();
    const tilt = (x: number) => pose(x, { headDeg: 20 });
    let { t, snap } = hold(eng, t0 + 100, 10500, tilt);
    expect(snap.coachingCount).toBe(1);
    expect(snap.popupCount).toBe(0);
    ({ t, snap } = hold(eng, t + 100, 6000, tilt));
    expect(snap.popupCount).toBe(1);
    expect(snap.popupIndex).toBe(1);
    ({ t, snap } = hold(eng, t + 100, 17000, tilt));
    expect(snap.popupIndex).toBe(1);
    ({ snap } = hold(eng, t + 100, 3000, tilt));
    expect(snap.popupIndex).toBe(2);
    expect(snap.popupCount).toBe(2);
  });

  it("starts again from the 1st popup after returning to the baseline", () => {
    const { eng, t: t0 } = calibrated();
    const tilt = (x: number) => pose(x, { headDeg: 20 });
    let { t, snap } = hold(eng, t0 + 100, 16500, tilt);
    expect(snap.popupIndex).toBe(1);
    ({ t, snap } = hold(eng, t + 100, S.recoveryMs + 500, (x) => pose(x)));
    expect(snap.state).toBe("in_range");
    expect(snap.popupIndex).toBe(0);
    ({ snap } = hold(eng, t + 100, 16500, tilt));
    expect(snap.popupIndex).toBe(1);
    expect(snap.popupCount).toBe(2);
  });

  it("does not advance the popup timer while looking down", () => {
    const { eng, t: t0 } = calibrated();
    const tilt = (x: number) => pose(x, { headDeg: 20 });
    let { t } = hold(eng, t0 + 100, 12000, tilt);
    ({ t } = hold(eng, t + 100, 30000, (x) => pose(x, { lookDown: 0.7 })));
    expect(eng.popupCount).toBe(0);
    ({ t } = hold(eng, t + 100, 2000, tilt));
    expect(eng.popupCount).toBe(0);
    hold(eng, t + 100, 2500, tilt);
    expect(eng.popupCount).toBe(1);
  });

  it("counts the other-window notification on its own timer (notifyFirstMs, then notifyRepeatMs)", () => {
    const { eng, t: t0 } = calibrated();
    const tilt = (x: number) => pose(x, { headDeg: 20 });
    let { t, snap } = hold(eng, t0 + 100, 24000, tilt);
    expect(snap.popupIndex).toBe(1);
    expect(snap.notifyCount).toBe(0);
    ({ t, snap } = hold(eng, t + 100, 2000, tilt));
    expect(snap.notifyIndex).toBe(1);
    ({ t, snap } = hold(eng, t + 100, 37000, tilt));
    expect(snap.notifyIndex).toBe(1);
    ({ t, snap } = hold(eng, t + 100, 3000, tilt));
    expect(snap.notifyIndex).toBe(2);
    expect(snap.notifyCount).toBe(2);
    ({ snap } = hold(eng, t + 100, S.recoveryMs + 500, (x) => pose(x)));
    expect(snap.notifyIndex).toBe(0);
  });

  it("keeps counting when a background window slows the measurement loop to about one frame per second", () => {
    const { eng, t: t0 } = calibrated();
    const { snap } = hold(eng, t0 + 1000, S.notifyFirstMs + 5000, (x) => pose(x, { headDeg: 20 }), 1000);
    expect(snap.coachingCount).toBeGreaterThanOrEqual(1);
    expect(snap.notifyIndex).toBe(1);
  });
});
