import { COLOR_HEX } from './science/model';
import type { RecordRow, Kind } from './lib/types';

export const Swatch = ({ c }: { c: string }) => <span className="swatch" style={{ background: COLOR_HEX[c] ?? '#ccc' }} />;
export const Tube = ({ c, label }: { c: string; label?: string }) => (
  <span className="tube"><i style={{ background: COLOR_HEX[c] ?? '#ddd' }} />{label}</span>
);
export const lastOf = (rs: RecordRow[], k: Kind) => [...rs].reverse().find(r => r.kind === k);
export const allOf = (rs: RecordRow[], k: Kind) => rs.filter(r => r.kind === k);
export const KIND_LABEL: Record<Kind, string> = {
  order: '1차시 소화관 순서',
  predict_tract: '1차시 소화 예측', explain_tract: '1차시 예측 비교·설명', meal: '1차시 급식 적용',
  concept_check: '1차시 개념 확인',
  predict_enzyme: '2차시 효소 실험 예측', sim_run: '2차시 가상 시행', sim_reflect: '2차시 시뮬레이션 해석',
  real_plan: '2차시 실제 실험 설계', compare: '3차시 시뮬레이션-실제 비교', cer: '3차시 결론(CER)', peer_comment: '3차시 동료 평가',
};
export function minChars(s: string, n = 10) { return s.trim().length >= n; }
