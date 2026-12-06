import { FilesetResolver, PoseLandmarker, type NormalizedLandmark } from "@mediapipe/tasks-vision";
import type { Point } from "../engine/types";

const base = import.meta.env.BASE_URL;
const WASM = `${base}mediapipe`;
const MODEL = `${base}models/pose_landmarker_lite.task`;

export type PoseFrame = {
  points: Point[];
  poseCount: number;
  inferMs: number;
};

async function withRetry<T>(run: () => Promise<T>, attempts = 4): Promise<T> {
  let last: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await run();
    } catch (err) {
      last = err;
      await new Promise((r) => setTimeout(r, 400 * (i + 1) + Math.floor(Math.random() * 350)));
    }
  }
  throw last;
}

export async function createPoseLandmarker(): Promise<PoseLandmarker> {
  const vision = await withRetry(() => FilesetResolver.forVisionTasks(WASM));
  const options = {
    runningMode: "VIDEO" as const,
    numPoses: 2,
    minPoseDetectionConfidence: 0.5,
    minPosePresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
  };
  return PoseLandmarker.createFromOptions(vision, {
    ...options,
    baseOptions: { modelAssetPath: MODEL, delegate: "GPU" },
  }).catch(() =>
    PoseLandmarker.createFromOptions(vision, {
      ...options,
      baseOptions: { modelAssetPath: MODEL, delegate: "CPU" },
    }),
  );
}

let lastVideoTs = 0;

/** VIDEO 모드는 직전보다 큰 시각만 받는다. 세션을 다시 시작해도 같은 값을 넘기지 않는다. */
export function nextVideoTimestamp(nowMs: number): number {
  const ts = Math.max(nowMs, lastVideoTs + 1);
  lastVideoTs = ts;
  return ts;
}

export function detectPose(landmarker: PoseLandmarker, video: HTMLVideoElement | ImageBitmap, timestampMs: number): PoseFrame {
  const t0 = performance.now();
  const result = landmarker.detectForVideo(video, nextVideoTimestamp(timestampMs));
  const inferMs = performance.now() - t0;
  const poses = result.landmarks ?? [];
  const first = poses[0] as NormalizedLandmark[] | undefined;
  const points: Point[] = (first ?? []).map((lm) => ({
    x: lm.x,
    y: lm.y,
    visibility: lm.visibility ?? 1,
  }));
  return { points, poseCount: poses.length, inferMs };
}

type FrameGrabber = { grabFrame(): Promise<ImageBitmap> };
const grabbers = new WeakMap<MediaStreamTrack, FrameGrabber>();

/**
 * 다른 탭·창으로 가면 Chrome이 <video> 화면 갱신을 멈춰 새 프레임이 안 들어온다.
 * 그때는 카메라 트랙에서 직접 한 장을 받아 온다(ImageCapture, Chrome·Edge 지원). 지원하지 않으면 null.
 */
export function grabTrackFrame(stream: MediaStream): Promise<ImageBitmap> | null {
  const track = stream.getVideoTracks()[0];
  const Ctor = (window as unknown as { ImageCapture?: new (t: MediaStreamTrack) => FrameGrabber }).ImageCapture;
  if (!track || track.readyState !== "live" || !Ctor) return null;
  let g = grabbers.get(track);
  if (!g) {
    g = new Ctor(track);
    grabbers.set(track, g);
  }
  return g.grabFrame();
}
