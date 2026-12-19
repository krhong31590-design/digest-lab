export type Kind =
  | 'order'            // 1차시 소화관 순서
  | 'predict_tract'   // 1차시 예측(소화 기관×영양소)
  | 'explain_tract'   // 1차시 예측과 결과 비교 후 설명
  | 'meal'            // 1차시 급식 적용
  | 'concept_check'   // 1차시 개념 확인 문항
  | 'predict_enzyme'  // 2차시 효소 실험 예측
  | 'sim_run'         // 2차시 가상 시행
  | 'sim_reflect'     // 2차시 시뮬레이션 해석
  | 'real_plan'       // 2차시 실제 실험 설계(모둠)
  | 'compare'         // 3차시 시뮬레이션-실제 비교
  | 'cer'             // 3차시 CER 결론
  | 'peer_comment';   // 3차시 동료 평가

export interface RecordRow {
  id: string; class_code: string; student_id: string; kind: Kind;
  payload: any; published: boolean; created_at: string;
}
export interface Student { id: string; class_code: string; number: number; name: string }
export interface MenuItem { name: string; nutrients: ('starch' | 'protein' | 'fat')[] }
export interface RubricItem { key: string; label: string; levels: string[] }
export interface ClassInfo { code: string; name: string; menu: MenuItem[]; rubric: RubricItem[] }
export interface GroupResult {
  id: string; class_code: string; group_code: string; tubes: any[]; note: string; updated_at: string; submitted_by?: string;
}
export interface Score { class_code: string; student_id: string; rubric_key: string; level: number; memo: string }

export const DEFAULT_MENU: MenuItem[] = [
  { name: '잡곡밥', nutrients: ['starch'] },
  { name: '제육볶음', nutrients: ['protein', 'fat'] },
  { name: '달걀찜', nutrients: ['protein'] },
  { name: '감자조림', nutrients: ['starch'] },
];
export const DEFAULT_RUBRIC: RubricItem[] = [
  { key: 'design', label: '탐구 설계 (변인 통제)', levels: ['변인을 구분하지 못함', '변인은 알지만 여러 개를 함께 바꿈', '하나만 바꾸고 이유를 설명함', '하나만 바꾸고 나머지 통제 이유까지 설명함'] },
  { key: 'data', label: '자료 해석', levels: ['결과를 말하지 못함', '결과를 나열함', '결과의 경향을 설명함', '경향과 예측의 차이를 함께 설명함'] },
  { key: 'claim', label: '결론의 근거', levels: ['근거 없는 주장', '근거가 있으나 자료와 맞지 않음', '자료를 근거로 주장함', '자료와 과학 개념(효소의 작용)으로 추론함'] },
];

export interface Store {
  mode: 'local' | 'supabase';
  // 교사
  teacherLogin(email: string, password: string, signUp: boolean): Promise<string | null>; // 오류 메시지 또는 null
  teacherLogout(): Promise<void>;
  teacherSession(): Promise<boolean>;
  createClass(name: string): Promise<ClassInfo>;
  myClasses(): Promise<ClassInfo[]>;
  saveClass(c: ClassInfo): Promise<void>;
  scores(code: string): Promise<Score[]>;
  saveScore(s: Score): Promise<void>;
  setPublished(id: string, v: boolean): Promise<void>;
  // 학생/공용
  getClass(code: string): Promise<ClassInfo | null>;
  joinClass(code: string, number: number, name: string): Promise<Student | null>;
  students(code: string): Promise<Student[]>;
  records(code: string, studentId?: string): Promise<RecordRow[]>;
  publishedRecords(code: string): Promise<RecordRow[]>;
  addRecord(r: Omit<RecordRow, 'id' | 'created_at' | 'published'>): Promise<RecordRow>;
  groupResult(code: string, group: string): Promise<GroupResult | null>;
  groupResults(code: string): Promise<GroupResult[]>;
  saveGroupResult(g: Omit<GroupResult, 'id' | 'updated_at'>): Promise<void>;
}
