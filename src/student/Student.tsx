import { useEffect, useMemo, useState } from 'react';
import { store } from '../lib/store';
import type { ClassInfo, Student as Stu, RecordRow, GroupResult } from '../lib/types';
import { StudentCtx, lesson1Complete } from './context';
import Lesson1 from './Lesson1';
import Lesson2 from './Lesson2';
import Lesson3 from './Lesson3';

export default function Student({ onExit }: { onExit: () => void }) {
  const [cls, setCls] = useState<ClassInfo | null>(null);
  const [student, setStudent] = useState<Stu | null>(() => { try { return JSON.parse(sessionStorage.getItem('dl-stu') || 'null'); } catch { return null; } });
  const [records, setRecords] = useState<RecordRow[]>([]);
  const [groups, setGroups] = useState<GroupResult[]>([]);
  const [tab, setTab] = useState<1 | 2 | 3>(1);
  const [code, setCode] = useState(''); const [num, setNum] = useState(''); const [name, setName] = useState('');
  const [err, setErr] = useState('');

  async function load(s: Stu) {
    const c = await store.getClass(s.class_code);
    setCls(c);
    setRecords(await store.records(s.class_code, s.id));
    setGroups(await store.groupResults(s.class_code));
  }
  useEffect(() => { if (student) load(student).catch(() => setErr('불러오기 실패')); }, [student?.id]);

  async function join() {
    setErr('');
    const n = Number(num);
    if (!/^\d{4}$/.test(code) || !Number.isInteger(n) || n <= 0 || !name.trim()) { setErr('학급 코드(4자리 숫자), 번호, 이름을 모두 입력하세요.'); return; }
    const s = await store.joinClass(code, n, name.trim());
    if (!s) { setErr('입장할 수 없습니다. 학급 코드와 번호·이름을 확인하세요. (이미 등록된 번호는 같은 이름이어야 합니다)'); return; }
    sessionStorage.setItem('dl-stu', JSON.stringify(s)); setStudent(s);
  }

  const value = useMemo(() => cls && student ? {
    cls, student, records, groups,
    async save(kind: RecordRow['kind'], payload: any) { await store.addRecord({ class_code: cls.code, student_id: student.id, kind, payload }); setRecords(await store.records(cls.code, student.id)); },
    async saveGroup(group_code: string, tubes: any[], note: string) { await store.saveGroupResult({ class_code: cls.code, group_code, tubes, note, submitted_by: `${student.number}번 ${student.name}` }); setGroups(await store.groupResults(cls.code)); },
    async reload() { await load(student); },
  } : null, [cls, student, records, groups]);

  const l1Done = lesson1Complete(records);
  const activeTab: 1 | 2 | 3 = !l1Done ? 1 : tab;

  if (!student || !cls || !value) return (
    <div className="card">
      <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
        <span className="sticker st-teal">🧑‍🔬</span>
        <div>
          <div className="eyebrow">학생 입장</div>
          <h2 style={{ margin: '2px 0 4px' }}>학급 코드로 입장하세요</h2>
          <p className="small" style={{ margin: 0 }}>계정을 만들지 않습니다. 선생님이 알려 준 학급 코드(4자리)와 번호·이름을 입력하세요.</p>
        </div>
      </div>
      <div className="row" style={{ alignItems: 'flex-end' }}>
        <div style={{ flex: 1, minWidth: 140 }}><label>학급 코드 (4자리)</label><input value={code} onChange={e => setCode(e.target.value)} inputMode="numeric" maxLength={4} placeholder="예: 1234" /></div>
        <div style={{ width: 110 }}><label>번호</label><input value={num} onChange={e => setNum(e.target.value)} inputMode="numeric" placeholder="예: 7" /></div>
        <div style={{ flex: 2, minWidth: 160 }}><label>이름</label><input value={name} onChange={e => setName(e.target.value)} placeholder="이름" /></div>
      </div>
      {err && <p className="bad">{err}</p>}
      <div className="row" style={{ marginTop: 12 }}><button onClick={join}>입장</button><button className="ghost" onClick={onExit}>처음으로</button></div>
    </div>
  );

  return (
    <StudentCtx.Provider value={value}>
      <div className="card tight" style={{ display: 'flex', gap: 12, justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
        <div className="row">
          <span className="sticker sm st-teal">🧑‍🔬</span>
          <div><b>{cls.name}</b><div className="small">{student.number}번 {student.name} · 내 활동은 선생님 화면에 자동 저장됩니다</div></div>
        </div>
        <button className="ghost sm" onClick={() => { sessionStorage.removeItem('dl-stu'); setStudent(null); }}>나가기</button>
      </div>
      <div className="tabs">
        <button className={activeTab === 1 ? 'on' : ''} onClick={() => setTab(1)}>1차시 소화 과정</button>
        <button className={activeTab === 2 ? 'on' : ''} disabled={!l1Done} title={l1Done ? '' : '1차시 활동 1~4를 모두 마치면 열려요'} onClick={() => setTab(2)}>2차시 효소 실험 {l1Done ? '' : '🔒'}</button>
        <button className={activeTab === 3 ? 'on' : ''} disabled={!l1Done} title={l1Done ? '' : '1차시 활동 1~4를 모두 마치면 열려요'} onClick={() => setTab(3)}>3차시 비교·발표 {l1Done ? '' : '🔒'}</button>
      </div>
      {!l1Done && <p className="small" style={{ marginTop: 0 }}>1차시 활동 1~4(순서 · 예측/시뮬레이션 · 급식 적용 · 개념 확인)를 모두 마치면 2·3차시가 열립니다.</p>}
      {activeTab === 1 && <Lesson1 onGoLesson2={() => setTab(2)} />}
      {activeTab === 2 && <Lesson2 />}
      {activeTab === 3 && <Lesson3 />}
    </StudentCtx.Provider>
  );
}
