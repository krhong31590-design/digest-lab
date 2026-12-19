// 교육용 단순화 모델: 중학교 수준의 소화 효소(아밀레이스) 실험과 소화관 모델
// 실제 값이 아니라 "경향"을 보여 주기 위한 이상화된 모델입니다.

export type Nutrient = 'starch' | 'protein' | 'fat';
export type Organ = 'mouth' | 'stomach' | 'small';

export const NUTRIENT_LABEL: Record<Nutrient, string> = { starch: '녹말(탄수화물)', protein: '단백질', fat: '지방' };
export const ORGAN_LABEL: Record<Organ, string> = { mouth: '입', stomach: '위', small: '소장' };
export const NUTRIENTS: Nutrient[] = ['starch', 'protein', 'fat'];
export const ORGANS: Organ[] = ['mouth', 'stomach', 'small'];

/** 어느 기관에서 어느 영양소의 화학적 소화가 일어나는가 (중학교 수준) */
export const DIGESTS: Record<Nutrient, Record<Organ, boolean>> = {
  starch: { mouth: true, stomach: false, small: true },
  protein: { mouth: false, stomach: true, small: true },
  fat: { mouth: false, stomach: false, small: true },
};

export interface Fact { agent: string; change: string }
export const FACTS: Record<Nutrient, Record<Organ, Fact | null>> = {
  starch: {
    mouth: { agent: '침 속 아밀레이스', change: '녹말 → 엿당(일부)' },
    stomach: null,
    small: { agent: '이자액의 아밀레이스, 소장 상피의 소화 효소', change: '녹말·엿당 → 포도당(최종 산물)' },
  },
  protein: {
    mouth: null,
    stomach: { agent: '위액 속 펩신(염산이 산성 환경 제공)', change: '단백질 → 중간 크기의 분해 산물(펩타이드)' },
    small: { agent: '이자액의 트립신, 소장 상피의 소화 효소', change: '펩타이드 → 아미노산(최종 산물)' },
  },
  fat: {
    mouth: null,
    stomach: null,
    small: { agent: '쓸개즙(소화 효소 없음, 지방을 작은 알갱이로 만듦) + 이자액의 라이페이스', change: '지방 → 지방산 + 모노글리세리드(최종 산물)' },
  },
};

export const END_PRODUCT: Record<Nutrient, string> = {
  starch: '포도당', protein: '아미노산', fat: '지방산·모노글리세리드',
};

/** 각 기관 통과 후 상태(단순화): big=원래 영양소, mid=중간 산물, end=최종 산물 비율 */
export function tractProfile(n: Nutrient): { organ: Organ; big: number; mid: number; end: number }[] {
  const rows = {
    starch: [ { big: 0.7, mid: 0.3, end: 0 }, { big: 0.7, mid: 0.3, end: 0 }, { big: 0, mid: 0, end: 1 } ],
    protein: [ { big: 1, mid: 0, end: 0 }, { big: 0.3, mid: 0.7, end: 0 }, { big: 0, mid: 0, end: 1 } ],
    fat: [ { big: 1, mid: 0, end: 0 }, { big: 1, mid: 0, end: 0 }, { big: 0, mid: 0, end: 1 } ],
  }[n];
  return ORGANS.map((organ, i) => ({ organ, ...rows[i] }));
}

/* ------------------ 아밀레이스 가상 실험 ------------------ */
export const TEMPS = [0, 20, 37, 50, 70, 90];
export const PHS = [3, 5, 7, 9];
export const ENZYMES = [0, 1, 2]; // 아밀레이스 용액 방울 수 (0 = 증류수 대조군)
export const TIMES = [5, 10];

export type Variable = 'temp' | 'ph' | 'enz';
export const VAR_LABEL: Record<Variable, string> = { temp: '온도', ph: 'pH', enz: '효소(아밀레이스) 양' };

export interface Cond { temp: number; ph: number; enz: number; time: number }
export const BASE: Cond = { temp: 37, ph: 7, enz: 1, time: 5 };

/** 온도에 따른 상대 활성(최적 약 37℃, 높은 온도에서는 효소가 변성되어 0) */
export function tempActivity(T: number): number {
  if (T <= 37) return Math.pow(2, (T - 37) / 10); // 낮은 온도: 느려질 뿐 파괴되지 않음
  const x = (T - 37) / 28;
  return Math.max(0, 1 - x * x);
}
/** pH에 따른 상대 활성(최적 약 pH 7) */
export function phActivity(pH: number): number {
  return Math.exp(-Math.pow(pH - 6.8, 2) / (2 * 1.2 * 1.2));
}
const K = 0.25;

/** 반응 후 남은 녹말 비율(0~1) */
export function starchRemaining(c: Cond): number {
  const rate = K * c.enz * tempActivity(c.temp) * phActivity(c.ph);
  return Math.exp(-rate * c.time);
}

export const IODINE_COLORS = ['청람색', '청람색(중간)', '옅은 청람색', '황갈색(아이오딘-아이오딘화 칼륨 용액 색)'] as const;
export const BENEDICT_COLORS = ['푸른색(변화 없음)', '녹색', '노란색', '주황색', '황적색'] as const;

/** 영양소 검출 반응별 표준 양성 색 (중학교 과학) */
export const DETECTION_LEGEND = [
  { nutrient: '녹말', test: '아이오딘 반응', color: '청람색', hex: '#1e3a8a' },
  { nutrient: '지방', test: '수단 Ⅲ 반응', color: '선홍색', hex: '#e0432f' },
  { nutrient: '단백질', test: '뷰렛 반응', color: '보라색', hex: '#7a4ba3' },
  { nutrient: '환원당', test: '베네딕트 반응', color: '황적색', hex: '#c05621' },
] as const;

export function iodineColor(s: number): string {
  if (s >= 0.7) return IODINE_COLORS[0];
  if (s >= 0.4) return IODINE_COLORS[1];
  if (s >= 0.15) return IODINE_COLORS[2];
  return IODINE_COLORS[3];
}
export function benedictColor(s: number): string {
  const g = 1 - s;
  if (g < 0.05) return BENEDICT_COLORS[0];
  if (g < 0.25) return BENEDICT_COLORS[1];
  if (g < 0.5) return BENEDICT_COLORS[2];
  if (g < 0.75) return BENEDICT_COLORS[3];
  return BENEDICT_COLORS[4];
}
export const COLOR_HEX: Record<string, string> = {
  '청람색': '#1e3a8a', '청람색(중간)': '#3b5bb5', '옅은 청람색': '#8095cc', '황갈색(아이오딘-아이오딘화 칼륨 용액 색)': '#b8742a',
  '푸른색(변화 없음)': '#3a7bd5', '녹색': '#5aa469', '노란색': '#d9c93a', '주황색': '#e8862b', '황적색': '#c05621',
  '선홍색': '#e0432f', '보라색': '#7a4ba3',
  // 이전 버전 기록 호환용
  '황갈색(아이오딘 용액 색)': '#b8742a',
  '진한 청남색': '#1e3a8a', '청남색(중간)': '#3b5bb5', '옅은 청자색': '#8095cc', '황적색(벽돌색)': '#c05621',
};

/** 기준 시행과 비교하여 바뀐 변인 목록 */
export function changedVars(base: Cond, c: Cond): (Variable | 'time')[] {
  const out: (Variable | 'time')[] = [];
  if (base.temp !== c.temp) out.push('temp');
  if (base.ph !== c.ph) out.push('ph');
  if (base.enz !== c.enz) out.push('enz');
  if (base.time !== c.time) out.push('time');
  return out;
}
