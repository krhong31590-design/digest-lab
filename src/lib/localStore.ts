import type { Store, ClassInfo, RecordRow, Student, GroupResult, Score } from './types';
import { DEFAULT_MENU, DEFAULT_RUBRIC } from './types';

const KEY = 'digestlab-local-v1';
interface DB { classes: ClassInfo[]; students: Student[]; records: RecordRow[]; groups: GroupResult[]; scores: Score[]; teacher: boolean }
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
function load(): DB {
  try { const s = localStorage.getItem(KEY); if (s) return JSON.parse(s); } catch { /* ignore */ }
  return { classes: [], students: [], records: [], groups: [], scores: [], teacher: false };
}
const save = (d: DB) => localStorage.setItem(KEY, JSON.stringify(d));

/** 이 브라우저 안에서만 동작하는 체험용 저장소 (Supabase 설정이 없을 때) */
export const localStore: Store = {
  mode: 'local',
  async teacherLogin(email, password) {
    if (!email || password.length < 4) return '이메일과 4자 이상의 비밀번호를 입력하세요(체험 모드).';
    const d = load(); d.teacher = true; save(d); return null;
  },
  async teacherLogout() { const d = load(); d.teacher = false; save(d); },
  async teacherSession() { return load().teacher; },
  async createClass(name) {
    const d = load();
    let code = '';
    do { code = String(Math.floor(1000 + Math.random() * 9000)); } while (d.classes.some(c => c.code === code));
    const c: ClassInfo = { code, name, menu: DEFAULT_MENU, rubric: DEFAULT_RUBRIC };
    d.classes.push(c); save(d); return c;
  },
  async myClasses() { return load().classes; },
  async saveClass(c) { const d = load(); d.classes = d.classes.map(x => x.code === c.code ? c : x); save(d); },
  async scores(code) { return load().scores.filter(s => s.class_code === code); },
  async saveScore(s) {
    const d = load();
    d.scores = d.scores.filter(x => !(x.class_code === s.class_code && x.student_id === s.student_id && x.rubric_key === s.rubric_key));
    d.scores.push(s); save(d);
  },
  async setPublished(id, v) { const d = load(); d.records.forEach(r => { if (r.id === id) r.published = v; }); save(d); },
  async getClass(code) { return load().classes.find(c => c.code === code) ?? null; },
  async joinClass(code, number, name) {
    const d = load();
    if (!d.classes.some(c => c.code === code)) return null;
    let s = d.students.find(x => x.class_code === code && x.number === number);
    if (!s) { s = { id: uid(), class_code: code, number, name }; d.students.push(s); save(d); }
    else if (s.name !== name) return null; // 같은 번호에 다른 이름이면 거절
    return s;
  },
  async students(code) { return load().students.filter(s => s.class_code === code).sort((a, b) => a.number - b.number); },
  async records(code, sid) { return load().records.filter(r => r.class_code === code && (!sid || r.student_id === sid)); },
  async publishedRecords(code) { return load().records.filter(r => r.class_code === code && r.published && r.kind === 'cer'); },
  async addRecord(r) {
    const d = load();
    const row: RecordRow = { ...r, id: uid(), created_at: new Date().toISOString(), published: false };
    d.records.push(row); save(d); return row;
  },
  async groupResult(code, g) { return load().groups.find(x => x.class_code === code && x.group_code === g) ?? null; },
  async groupResults(code) { return load().groups.filter(x => x.class_code === code); },
  async saveGroupResult(g) {
    const d = load();
    d.groups = d.groups.filter(x => !(x.class_code === g.class_code && x.group_code === g.group_code));
    d.groups.push({ ...g, id: uid(), updated_at: new Date().toISOString() }); save(d);
  },
};
