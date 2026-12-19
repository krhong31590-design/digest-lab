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
