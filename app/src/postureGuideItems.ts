/**
 * 기준 등록 전에 보여 주는 바른 자세 점검 항목.
 * 일반적인 사무 작업 자세 권고를 옮긴 안내이며, 앱이 이 항목을 판정하지는 않는다.
 * 사용자가 스스로 확인한 뒤 그 자세를 개인 기준으로 등록하도록 돕는다.
 */
export type GuideItem = { id: string; title: string; detail: string };

export const POSTURE_GUIDE_ITEMS: GuideItem[] = [
  { id: "hips", title: "엉덩이를 등받이 끝까지", detail: "의자 깊숙이 앉아 허리를 등받이에 기대고 곧게 세워요." },
  { id: "feet", title: "양발은 바닥에 평평하게", detail: "다리를 꼬지 말고 무릎이 엉덩이와 비슷한 높이가 되게 해요." },
  { id: "shoulders", title: "어깨 힘 빼고 높이 맞추기", detail: "어깨를 으쓱하지 말고 양쪽 높이가 같도록 내려놓아요." },
  { id: "head", title: "턱은 살짝 당기고 귀는 어깨 위로", detail: "고개를 앞으로 내밀지 말고, 옆에서 봤을 때 귀가 어깨 위에 오게 해요." },
  { id: "screen", title: "화면은 팔 길이, 눈높이 근처", detail: "화면 윗부분이 눈높이와 비슷하고 팔을 뻗으면 닿을 거리로 맞춰요." },
];

export function isGuideComplete(checked: Record<string, boolean>): boolean {
  return POSTURE_GUIDE_ITEMS.every((item) => checked[item.id] === true);
}
