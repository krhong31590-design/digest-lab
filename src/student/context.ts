import { createContext, useContext } from 'react';
import type { ClassInfo, Student as Stu, RecordRow, GroupResult } from '../lib/types';

export interface Ctx {
  cls: ClassInfo; student: Stu; records: RecordRow[]; groups: GroupResult[];
  save(kind: RecordRow['kind'], payload: any): Promise<void>;
  saveGroup(group_code: string, tubes: any[], note: string): Promise<void>;
  reload(): Promise<void>;
}
export const StudentCtx = createContext<Ctx>(null as any);
export const useStudent = () => useContext(StudentCtx);
export const has = (rs: RecordRow[], kind: RecordRow['kind']) => rs.some(r => r.kind === kind);
export const mealDone = (rs: RecordRow[]) => rs.some(r => r.kind === 'meal' && r.payload?.nut?.why);
// 1차시 활동 1~4(순서·예측/시뮬레이션·급식 적용·개념 확인)를 모두 마쳐야 2·3차시가 열린다.
export const lesson1Complete = (rs: RecordRow[]) =>
  has(rs, 'order') && has(rs, 'explain_tract') && mealDone(rs) && has(rs, 'concept_check');
