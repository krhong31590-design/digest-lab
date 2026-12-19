import type { Nutrient } from './model';

/**
 * 영양소 기본 구조를 손그림(두들) 스타일로 단순화한 교수용 모형.
 * - 녹말: 포도당(육각형)이 여러 개 이어진 구조
 * - 단백질: 아미노산(구슬)이 길게 이어져 접힌 구조
 * - 지방: 글리세롤에 지방산 꼬리 3개가 붙은 구조
 * ※ 실제 분자 구조를 과학적으로 단순화한 '모형'이며, 분자 하나하나의 정확한 모양은 아니다.
 */
export const DOODLE_CAPTION: Record<Nutrient, string> = {
  starch: '포도당이 여러 개 이어짐',
  protein: '아미노산이 길게 이어져 접힘',
  fat: '글리세롤 + 지방산 3개',
};

const ALT: Record<Nutrient, string> = {
  starch: '녹말: 포도당이 여러 개 이어 붙은 구조를 단순화한 모형',
  protein: '단백질: 아미노산이 길게 이어져 접힌 구조를 단순화한 모형',
  fat: '지방: 글리세롤에 지방산 3개가 붙은 구조를 단순화한 모형',
};

// 손그림 느낌의 육각형(포도당) 꼭짓점
function hex(cx: number, cy: number, r = 10.5, wob = 0): string {
  const pts = [
    [cx - r, cy + wob],
    [cx - r / 2, cy - r * 0.86 + wob * 0.4],
    [cx + r / 2, cy - r * 0.86 - wob * 0.3],
    [cx + r, cy - wob * 0.5],
    [cx + r / 2, cy + r * 0.86 + wob * 0.3],
    [cx - r / 2, cy + r * 0.86 - wob * 0.4],
  ];
  return pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ') + ' Z';
}

function StarchDoodle() {
  const centers: [number, number, number][] = [
    [15, 43, 0.6], [37, 36, -0.5], [59, 42, 0.4], [81, 35, -0.6], [103, 42, 0.5],
  ];
  const branch: [number, number, number] = [59, 17, -0.4];
  return (
    <>
      <g fill="#ffffff" stroke="#111111" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
        {centers.map(([x, y, w], i) => <path key={i} d={hex(x, y, 10.5, w)} />)}
        <path d={hex(branch[0], branch[1], 10.5, branch[2])} />
      </g>
      {/* 이어진 결합(선) */}
      <g stroke="#111111" strokeWidth="1.7" strokeLinecap="round">
        <path d="M25.5 39.5 L26.8 39.2" />
        <path d="M47.5 38.5 L48.6 38.8" />
        <path d="M69.5 39.2 L70.5 38.6" />
        <path d="M91.5 38.4 L92.4 38.6" />
        <path d="M59 27.5 L59 31.6" />
      </g>
      {/* 꼭짓점 강조 점 (손그림 느낌) */}
      <g fill="#111111">
        <circle cx="15" cy="43" r="1.4" /><circle cx="37" cy="36" r="1.4" /><circle cx="59" cy="42" r="1.4" />
        <circle cx="81" cy="35" r="1.4" /><circle cx="103" cy="42" r="1.4" /><circle cx="59" cy="17" r="1.4" />
      </g>
    </>
  );
}

function ProteinDoodle() {
  const beads: [number, number][] = [
    [13, 20], [24, 12], [36, 15], [47, 24], [58, 17],
    [70, 11], [82, 17], [93, 28], [83, 40], [70, 44],
    [58, 37], [46, 44], [34, 49], [21, 43],
  ];
  const path = beads.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x} ${y}`).join(' ');
  return (
    <>
      <path d={path} fill="none" stroke="#111111" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <g fill="#ffffff" stroke="#111111" strokeWidth="1.6">
        {beads.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5.2" />)}
      </g>
      <g fill="#111111">
        {beads.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.1" />)}
      </g>
    </>
  );
}

function FatDoodle() {
  const nodes: [number, number][] = [[22, 16], [25, 32], [22, 48]];
  const tails = [
    'M27 15 C40 10, 48 20, 60 15 C72 10, 82 20, 94 14 C100 11, 105 13, 109 12',
    'M30 32 C42 27, 52 37, 64 32 C76 27, 86 37, 98 31 C103 29, 107 30, 110 29',
    'M27 48 C40 43, 50 53, 62 48 C74 43, 84 53, 96 47 C102 44, 106 46, 109 45',
  ];
  return (
    <>
      {/* 글리세롤 뼈대 */}
      <g fill="#ffffff" stroke="#111111" strokeWidth="1.7" strokeLinecap="round">
        <path d="M22 16 L25 32 L22 48" fill="none" />
        {nodes.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4.2" />)}
      </g>
      {/* 지방산 꼬리 3개 */}
      <g fill="none" stroke="#111111" strokeWidth="1.8" strokeLinecap="round">
        {tails.map((d, i) => <path key={i} d={d} />)}
      </g>
      {/* 꼬리 끝의 작은 점 */}
      <g fill="#111111">
        <circle cx="109" cy="12" r="1.3" /><circle cx="110" cy="29" r="1.3" /><circle cx="109" cy="45" r="1.3" />
      </g>
      <g fontSize="7.5" fill="#737373" fontWeight="600" fontFamily="inherit">
        <text x="4" y="34">글리세롤</text>
        <text x="76" y="60">지방산 3개</text>
      </g>
    </>
  );
}

export function NutrientDoodle({ nutrient, small = false }: { nutrient: Nutrient; small?: boolean }) {
  return (
    <svg
      className={small ? 'doodle sm' : 'doodle'}
      viewBox="0 0 120 66"
      role="img"
      aria-label={ALT[nutrient]}
    >
      <title>{ALT[nutrient]}</title>
      <desc>실제 분자 구조를 단순화한 교육용 모형입니다.</desc>
      {nutrient === 'starch' && <StarchDoodle />}
      {nutrient === 'protein' && <ProteinDoodle />}
      {nutrient === 'fat' && <FatDoodle />}
    </svg>
  );
}
