import { useEffect, useMemo, useRef, useState } from 'react';
import { store } from '../lib/store';
import type { ClassInfo, RecordRow, Score, Student, GroupResult, RubricItem } from '../lib/types';
import { DEFAULT_RUBRIC, DEFAULT_MENU } from '../lib/types';
import { Swatch, KIND_LABEL } from '../ui';
import { NUTRIENTS, NUTRIENT_LABEL, ORGAN_LABEL, DIGESTS, ORGANS, VAR_LABEL } from '../science/model';
import type { Nutrient, Variable } from '../science/model';

/* ---------- 로그인 ---------- */
function Login({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState(''); const [pw, setPw] = useState('');
  const [signUp, setSignUp] = useState(false); const [err, setErr] = useState('');
  async function go() {
    setErr('');
    if (!email.includes('@') || pw.length < 6) { setErr('이메일과 6자 이상의 비밀번호를 입력하세요.'); return; }
    const e = await store.teacherLogin(email.trim(), pw, signUp);
    if (e) { setErr(e); return; }
    if (signUp && store.mode === 'supabase') { setErr('가입 확인 메일이 발송될 수 있습니다. 메일 확인 후 로그인하거나, Supabase에서 이메일 확인을 끄세요.'); setSignUp(false); return; }
    onDone();
  }
  return (
    <div className="card">
      <h2>교사 로그인</h2>
      {store.mode === 'local' && <p className="note">체험 모드에서는 아무 이메일과 6자 이상 비밀번호로 입장할 수 있습니다. 실제 학급 간 공유는 Supabase를 연결하세요.</p>}
      <label>이메일</label><input value={email} onChange={e => setEmail(e.target.value)} />
      <label>비밀번호</label><input type="password" value={pw} onChange={e => setPw(e.target.value)} />
      {err && <p className="bad">{err}</p>}
      <div className="row" style={{ marginTop: 10 }}>
        <button onClick={go}>{signUp ? '가입' : '로그인'}</button>
        <button className="ghost" onClick={() => setSignUp(!signUp)}>{signUp ? '로그인으로' : '처음이신가요? 가입'}</button>
      </div>
    </div>
  );
}

/* ---------- 진행 단계 정의 ---------- */
const STEPS: { key: string; label: string; check: (rs: RecordRow[]) => boolean }[] = [
  { key: 'order', label: '순서', check: rs => rs.some(r => r.kind === 'order') },
  { key: 'predict_tract', label: '예측', check: rs => rs.some(r => r.kind === 'predict_tract') },
  { key: 'explain_tract', label: '설명', check: rs => rs.some(r => r.kind === 'explain_tract') },
  { key: 'meal', label: '급식', check: rs => rs.some(r => r.kind === 'meal' && r.payload?.nut?.why) },
  { key: 'predict_enzyme', label: '효소예측', check: rs => rs.some(r => r.kind === 'predict_enzyme') },
  { key: 'sim_reflect', label: '시뮬해석', check: rs => rs.some(r => r.kind === 'sim_reflect') },
  { key: 'real_plan', label: '실험설계', check: rs => rs.some(r => r.kind === 'real_plan') },
  { key: 'compare', label: '비교', check: rs => rs.some(r => r.kind === 'compare') },
  { key: 'cer', label: 'CER', check: rs => rs.some(r => r.kind === 'cer') },
];
function simStats(rs: RecordRow[]) {
  const runs = rs.filter(r => r.kind === 'sim_run').map(r => r.payload as any);
  return { runs: runs.length, controlled: runs.filter(r => r.controlled).length, predHit: runs.filter(r => r.predicted === r.observed).length };
}
function progress(rs: RecordRow[]) { return STEPS.filter(s => s.check(rs)).length; }
const DEG_KOR = ['안 됨', '일부', '많이'];

/* ---------- 교사 화면 ---------- */
export default function Teacher({ onExit }: { onExit: () => void }) {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [code, setCode] = useState('');
  const [newName, setNewName] = useState('');
  const [students, setStudents] = useState<Student[]>([]);
  const [recs, setRecs] = useState<RecordRow[]>([]);
  const [groups, setGroups] = useState<GroupResult[]>([]);
  const [scores, setScores] = useState<Score[]>([]);
  const [tab, setTab] = useState<'dash' | 'students' | 'share' | 'groups' | 'menu' | 'rubric' | 'export'>('dash');
  const [updated, setUpdated] = useState('');
  const timer = useRef<number | null>(null);
  const cls = classes.find(c => c.code === code) ?? null;

  async function refreshClasses() {
    const cs = await store.myClasses(); setClasses(cs);
    if (cs.length && !cs.some(c => c.code === code)) setCode(cs[0].code);
  }
  async function refresh() {
    if (!cls) return;
    setStudents(await store.students(cls.code));
    setRecs(await store.records(cls.code));
    setGroups(await store.groupResults(cls.code));
    setScores(await store.scores(cls.code));
    setUpdated(new Date().toLocaleTimeString());
  }
  useEffect(() => { store.teacherSession().then(v => { setAuthed(v); if (v) refreshClasses(); }); }, []);
  useEffect(() => { if (cls) refresh(); }, [code, classes.length]);
  useEffect(() => {
    if (!cls) return;
    timer.current = window.setInterval(refresh, 8000);
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [cls?.code, classes.length]);

  if (authed === null) return <p>확인 중…</p>;
  if (!authed) return <Login onDone={async () => { setAuthed(true); await refreshClasses(); }} />;

  async function createClass() {
    if (!newName.trim()) return;
    const c = await store.createClass(newName.trim()); setNewName('');
    await refreshClasses(); setCode(c.code);
  }
  async function patchClass(p: Partial<ClassInfo>) {
    if (!cls) return;
    const next = { ...cls, ...p };
    await store.saveClass(next);
    setClasses(classes.map(c => c.code === next.code ? next : c));
  }

  return (
    <>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div className="row">
          <b>교사 화면</b>
          <select style={{ maxWidth: 260 }} value={code} onChange={e => setCode(e.target.value)}>
            {classes.map(c => <option key={c.code} value={c.code}>{c.name} (코드 {c.code})</option>)}
          </select>
        </div>
        <div className="row">
          {cls && <span className="small">자동 새로고침 8초 · {updated}</span>}
          <button className="ghost" onClick={async () => { await store.teacherLogout(); setAuthed(false); }}>로그아웃</button>
          <button className="ghost" onClick={onExit}>나가기</button>
        </div>
      </div>

      {classes.length === 0 && (
        <div className="card"><h2>첫 학급을 만들어 보세요</h2>
          <label>학급 이름 (예: 2학년 3반)</label>
          <div className="row"><input value={newName} onChange={e => setNewName(e.target.value)} style={{ maxWidth: 300 }} /><button onClick={createClass}>학급 만들기</button></div>
        </div>
      )}

      {cls && (
        <>
          <div className="card" style={{ padding: 10 }}>
            <b>{cls.name}</b> · 학생 입장 코드 <span className="chip" style={{ fontSize: 20 }}>{cls.code}</span> · 학생 {students.length}명
            <button className="ghost" style={{ marginLeft: 10 }} onClick={refresh}>지금 새로고침</button>
          </div>
          <div className="tabs">
            {([['dash', '진행 현황'], ['students', '학생별 포트폴리오·평가'], ['share', '공개 승인'], ['groups', '모둠 실제 실험'], ['menu', '급식 메뉴'], ['rubric', '루브릭'], ['export', '내보내기']] as const).map(([k, v]) =>
              <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{v}</button>)}
          </div>
          {tab === 'dash' && <Dash students={students} recs={recs} groups={groups} />}
          {tab === 'students' && <Portfolios cls={cls} students={students} recs={recs} groups={groups} scores={scores} saveScore={async (s) => { await store.saveScore(s); setScores(await store.scores(cls.code)); }} />}
          {tab === 'share' && <Share recs={recs} students={students} onToggle={async (id, v) => { await store.setPublished(id, v); await refresh(); }} onRefresh={refresh} />}
          {tab === 'groups' && <Groups groups={groups} />}
          {tab === 'menu' && <MenuEditor cls={cls} onSave={patchClass} />}
          {tab === 'rubric' && <RubricEditor cls={cls} onSave={patchClass} />}
          {tab === 'export' && <Export cls={cls} students={students} recs={recs} groups={groups} scores={scores} />}
        </>
      )}
      {cls && (
        <div className="card">
          <label>새 학급 추가</label>
          <div className="row"><input value={newName} onChange={e => setNewName(e.target.value)} style={{ maxWidth: 260 }} placeholder="학급 이름" /><button className="ghost" onClick={createClass}>학급 만들기</button></div>
        </div>
      )}
    </>
  );
}

/* ---------- 대시보드 ---------- */
function Dash({ students, recs, groups }: { students: Student[]; recs: RecordRow[]; groups: GroupResult[] }) {
  const byStu = (id: string) => recs.filter(r => r.student_id === id);
  const allRuns = recs.filter(r => r.kind === 'sim_run').map(r => r.payload as any);
  const predGrids = recs.filter(r => r.kind === 'predict_tract').map(r => r.payload);
  const enz = recs.filter(r => r.kind === 'predict_enzyme').map(r => r.payload);
  const reflect = recs.filter(r => r.kind === 'sim_reflect').map(r => r.payload);
  const cers = recs.filter(r => r.kind === 'cer').map(r => r.payload);
  const cellErr: Record<string, number> = {};
  for (const p of predGrids) for (const n of NUTRIENTS) for (const o of ORGANS) {
    const k = `${n}:${o}`; if ((!!p.grid[k]) !== DIGESTS[n][o]) cellErr[k] = (cellErr[k] ?? 0) + 1;
  }
  const topErr = Object.entries(cellErr).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const started = students.filter(s => byStu(s.id).length > 0).length;
  const ctrlRate = allRuns.length ? Math.round(100 * allRuns.filter(r => r.controlled).length / allRuns.length) : 0;
  const hitRate = allRuns.length ? Math.round(100 * allRuns.filter(r => r.predicted === r.observed).length / allRuns.length) : 0;

  return (
    <>
      <div className="row">
        <div className="card" style={{ flex: 1, minWidth: 150 }}><div className="small">참여 학생</div><div style={{ fontSize: 28 }}><b>{started}</b> / {students.length}</div></div>
        <div className="card" style={{ flex: 1, minWidth: 150 }}><div className="small">가상 시행 수</div><div style={{ fontSize: 28 }}><b>{allRuns.length}</b></div><div className="small">변인 통제율 {ctrlRate}%</div></div>
        <div className="card" style={{ flex: 1, minWidth: 150 }}><div className="small">시행 전 예측 적중률</div><div style={{ fontSize: 28 }}><b>{hitRate}%</b></div></div>
        <div className="card" style={{ flex: 1, minWidth: 150 }}><div className="small">CER 제출 / 공개</div><div style={{ fontSize: 28 }}><b>{cers.length}</b> / {recs.filter(r => r.kind === 'cer' && r.published).length}</div></div>
      </div>

      <div className="card">
        <h3>오개념·어려움 신호</h3>
        {predGrids.length === 0 && <p className="small">아직 1차시 예측 데이터가 없습니다.</p>}
        {topErr.length > 0 && <>
          <p className="small">1차시 소화 기관 예측에서 가장 많이 틀린 칸 (전체 {predGrids.length}명 중):</p>
          {topErr.map(([k, v]) => { const [n, o] = k.split(':'); return <span key={k} className="chip">{NUTRIENT_LABEL[n as Nutrient]}·{ORGAN_LABEL[o as keyof typeof ORGAN_LABEL]}: {v}명</span>; })}
        </>}
        <p className="small" style={{ marginTop: 8 }}>효소 최적 온도 예측: {enz.length ? `${enz.filter(e => e.optTempCorrect).length}/${enz.length}명 정답(37℃)` : '데이터 없음'}
          {' · '}아이오딘 색 해석: {reflect.length ? `${reflect.filter(r => r.q1Correct).length}/${reflect.length}명 정답` : '데이터 없음'}
          {' · '}가장 잘 분해된 시행 고르기: {reflect.length ? `${reflect.filter(r => r.bestCorrect).length}/${reflect.length}명 정답` : '데이터 없음'}</p>
        {cers.length > 0 && <p className="small">CER 주장 선택: 37℃ 부근이 최적이라고 쓴 학생 {cers.filter(c => c.claimCorrect).length}/{cers.length}명</p>}
        {groups.length > 0 && <p className="small">모둠 실제 실험 기록 {groups.length}개 저장됨: {groups.map(g => `모둠 ${g.group_code}(${g.tubes.length}개 온도)`).join(', ')}</p>}
      </div>

      <div className="card" style={{ overflowX: 'auto' }}>
        <h3>학생별 진행 현황</h3>
        {students.length === 0 && <p className="small">아직 입장한 학생이 없습니다. 학생이 학급 코드로 입장하면 여기에 표시됩니다.</p>}
        <table>
          <thead><tr><th>번호</th><th>이름</th>{STEPS.map(s => <th key={s.key}>{s.label}</th>)}<th>시행</th><th>통제</th><th>예측적중</th><th>완료</th></tr></thead>
          <tbody>
            {students.map(s => {
              const rs = byStu(s.id); const st = simStats(rs);
              return (
                <tr key={s.id}><td>{s.number}</td><td>{s.name}</td>
                  {STEPS.map(step => <td key={step.key}><span className={`dot ${step.check(rs) ? 'done' : ''}`} /></td>)}
                  <td>{st.runs}</td><td className={st.runs && st.controlled < st.runs ? 'warn' : ''}>{st.controlled}</td><td>{st.predHit}</td>
                  <td><b>{Math.round(100 * progress(rs) / STEPS.length)}%</b></td></tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

/* ---------- 학생별 포트폴리오·평가 ---------- */
function Portfolios({ cls, students, recs, groups, scores, saveScore }: { cls: ClassInfo; students: Student[]; recs: RecordRow[]; groups: GroupResult[]; scores: Score[]; saveScore: (s: Score) => Promise<void> }) {
  const [sid, setSid] = useState('');
  const s = students.find(x => x.id === sid);
  const rs = useMemo(() => recs.filter(r => r.student_id === sid), [recs, sid]);
  const [memos, setMemos] = useState<Record<string, string>>({});
  useEffect(() => {
    const m: Record<string, string> = {};
    for (const sc of scores.filter(x => x.student_id === sid)) m[sc.rubric_key] = sc.memo;
    setMemos(m);
  }, [sid, scores]);
  const scoreOf = (key: string) => scores.find(x => x.student_id === sid && x.rubric_key === key);
  const pub = (kind: string) => [...rs].reverse().find(r => r.kind === kind);
  const peB = pub('predict_enzyme')?.payload;
  const simPayloads = rs.filter(x => x.kind === 'sim_run').map(x => x.payload);
  const srB = pub('sim_reflect')?.payload;
  const exB = pub('explain_tract')?.payload;
  const mealB = pub('meal')?.payload;
  const cerB = pub('cer')?.payload;
  const cmpB = pub('compare')?.payload;
  const badges: { label: string; items: string[]; hint: string }[] = [
    { label: '탐구 설계', hint: '2차시 설계·시행 기록', items: [
      peB?.iv ? `독립변인: ${VAR_LABEL[peB.iv as Variable]}` : '',
      peB?.controls?.length ? `통제변인 ${peB.controls.length}개 선택(${peB.optTempCorrect ? '최적온도 예측 정답' : '최적온도 예측 오답'})` : '',
      simPayloads.length ? `시행 ${simPayloads.length}회 중 통제 ${simPayloads.filter((x: any) => x.controlled).length}회` : '',
    ].filter(Boolean) },
    { label: '자료 해석', hint: '1·2차시 해석 기록', items: [
      srB ? `해석: 최적 시행 ${srB.bestCorrect ? '정답' : '오답'}, 아이오딘 해석 ${srB.q1Correct ? '정답' : '오답'}` : '',
      exB ? `소화 예측 ${exB.correctCount}/9 일치` : '',
      mealB?.total ? `급식 영양소 예측 ${mealB.score}/${mealB.total} 일치` : '',
    ].filter(Boolean) },
    { label: '결론 근거', hint: '3차시 결론 기록', items: [
      cerB ? `CER: 주장 ${cerB.claimCorrect ? '타당' : '재검토 필요'}, 근거 ${cerB.evidence.length}개, 추론 ${cerB.reasoning.length}자` : '',
      cmpB ? `시뮬-실제 비교: ${cmpB.judge === '일치' ? '대체로 일치' : cmpB.judge === 'partial' ? '일부 다름' : '많이 다름'}` : '',
      mealB?.nut?.why ? `급식 적용 서술: ${mealB.nut.why.length}자` : '',
    ].filter(Boolean) },
  ];
  const groupCode = pub('real_plan')?.payload.groupCode;
  const group = groups.find(g => g.group_code === groupCode);

  return (
    <>
      <div className="card">
        <label>학생 선택</label>
        <select value={sid} onChange={e => setSid(e.target.value)}>
          <option value="">-- 학생을 선택하세요 --</option>
          {students.map(x => <option key={x.id} value={x.id}>{x.number}번 {x.name} ({progress(recs.filter(r => r.student_id === x.id))}/{STEPS.length}단계)</option>)}
        </select>
      </div>
      {s && (
        <>
          <div className="card">
            <h3>{s.number}번 {s.name} · 생기부 참고 기록 요약</h3>
            <p className="small">아래 요약은 기록을 모아 보여 주는 자료이며, 문구를 자동으로 생성하지 않습니다. 교사가 직접 확인·평가합니다.</p>
            <div className="row" style={{ alignItems: 'stretch' }}>
              {badges.map(b => (
                <div key={b.label} className="card" style={{ flex: 1, minWidth: 220, background: '#fbfdfc' }}>
                  <b>{b.label}</b><div className="small">{b.hint}</div>
                  {b.items.length ? <ul>{b.items.map((t, i) => <li key={i}>{t}</li>)}</ul> : <p className="small">아직 기록이 없습니다.</p>}
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h3>루브릭 평가</h3>
            {cls.rubric.map(r => {
              const sc = scoreOf(r.key);
              return (
                <div key={r.key} style={{ marginBottom: 12 }}>
                  <b>{r.label}</b>
                  <div className="row">
                    {r.levels.map((lv, i) => <button key={i} className={sc?.level === i ? '' : 'ghost'} title={lv} onClick={() => saveScore({ class_code: cls.code, student_id: sid, rubric_key: r.key, level: i, memo: memos[r.key] ?? '' })}>{i + 1}수준</button>)}
                  </div>
                  {sc && <div className="small">선택: {sc.level + 1}수준 — {r.levels[sc.level]}</div>}
                  <input placeholder="이 준거에 대한 교사 메모" value={memos[r.key] ?? ''} onChange={e => setMemos({ ...memos, [r.key]: e.target.value })} onBlur={() => sc && saveScore({ ...sc, memo: memos[r.key] ?? '' })} />
                  <button className="ghost" style={{ marginTop: 4 }} disabled={!sc} onClick={() => sc && saveScore({ ...sc, memo: memos[r.key] ?? '' })}>메모 저장</button>
                </div>
              );
            })}
            <label>종합 메모 (생기부 작성 시 참고)</label>
            <textarea value={memos.overall ?? ''} onChange={e => setMemos({ ...memos, overall: e.target.value })} placeholder="예: 변인 통제를 스스로 설계하고, 실제 실험과 시뮬레이션의 차이를 근거로 설명함." />
            <button onClick={() => saveScore({ class_code: cls.code, student_id: sid, rubric_key: 'overall', level: 0, memo: memos.overall ?? '' })}>종합 메모 저장</button>
          </div>

          <div className="card">
            <h3>상세 기록</h3>
            <RecordView rs={rs} group={group} />
          </div>
        </>
      )}
    </>
  );
}

function RecordView({ rs, group }: { rs: RecordRow[]; group?: GroupResult }) {
  const latest = (k: RecordRow['kind']) => [...rs].reverse().find(r => r.kind === k);
  const order = latest('order'), pt = latest('predict_tract'), ex = latest('explain_tract'), meal = latest('meal');
  const pe = latest('predict_enzyme'), sr = latest('sim_reflect'), rp = latest('real_plan'), cmp = latest('compare'), cer = latest('cer');
  const runs = rs.filter(r => r.kind === 'sim_run').map(r => r.payload as any);
  const PCs = rs.filter(r => r.kind === 'peer_comment').map(r => r.payload);
  const orderKor: Record<string, string> = { mouth: '입', esophagus: '식도', stomach: '위', small: '소장', large: '대장', anus: '항문' };
  return (
    <>
      {order && <p><b>{KIND_LABEL.order}:</b> {order.payload.picked.map((k: string) => orderKor[k]).join('→')} · 이유: {order.payload.reason}</p>}
      {pt && <div><b>{KIND_LABEL.predict_tract}:</b><table><thead><tr><th></th>{ORGANS.map(o => <th key={o}>{ORGAN_LABEL[o]}</th>)}</tr></thead><tbody>{NUTRIENTS.map(n => <tr key={n}><th>{NUTRIENT_LABEL[n]}</th>{ORGANS.map(o => <td key={o}>예측 {pt.payload.grid[`${n}:${o}`] ? 'O' : 'X'} / 실제 {DIGESTS[n][o] ? 'O' : 'X'}</td>)}</tr>)}</tbody></table><div className="small">이유: {pt.payload.why}</div></div>}
      {ex && <p><b>{KIND_LABEL.explain_tract}:</b> {ex.payload.explain}</p>}
      {meal?.payload?.predNut && <p><b>{KIND_LABEL.meal}:</b> 영양소 예측 {meal.payload.score}/{meal.payload.total} 일치{meal.payload.nut?.why ? ` · 적용 서술: ${meal.payload.nut.why}` : ''}</p>}
      {pe && <p><b>{KIND_LABEL.predict_enzyme}:</b> 독립변인 {VAR_LABEL[pe.payload.iv as Variable]}, 통제변인 {pe.payload.controls.map((v: Variable) => VAR_LABEL[v]).join(', ')}, 최적온도 예측 {pe.payload.optTemp}℃({pe.payload.optTempCorrect ? '정답' : '오답'}) · 가설: {pe.payload.hypo}</p>}
      {runs.length > 0 && <div><b>가상 시행 ({runs.length}회):</b><div style={{ overflowX: 'auto' }}><table className="left"><thead><tr><th>#</th><th>온도</th><th>pH</th><th>효소</th><th>시간</th><th>예측</th><th>결과</th><th>남은 녹말</th><th>아이오딘</th><th>베네딕트</th><th>통제</th></tr></thead><tbody>{runs.map(r => <tr key={r.n}><td>{r.n}</td><td>{r.cond.temp}℃</td><td>{r.cond.ph}</td><td>{r.cond.enz}</td><td>{r.cond.time}분</td><td>{DEG_KOR[r.predicted]}</td><td>{DEG_KOR[r.observed]}</td><td>{Math.round(r.remaining * 100)}%</td><td><Swatch c={r.iodine} />{r.iodine}</td><td><Swatch c={r.benedict} />{r.benedict}</td><td className={r.controlled ? 'ok' : 'warn'}>{r.controlled ? 'O' : 'X'}</td></tr>)}</tbody></table></div></div>}
      {sr && <p><b>{KIND_LABEL.sim_reflect}:</b> 최적 시행 {sr.payload.bestRun}({sr.payload.bestCorrect ? '정답' : '오답'}), 아이오딘 해석 {sr.payload.q1Correct ? '정답' : '오답'} · {sr.payload.concl}</p>}
      {rp && <p><b>{KIND_LABEL.real_plan}:</b> 모둠 {rp.payload.groupCode} · 통제 조건: {rp.payload.controls.join(', ')} · 차이 예상: {rp.payload.diff}</p>}
      {group && <div><b>모둠 {group.group_code} 실제 실험:</b><table className="left"><thead><tr><th>온도</th><th>아이오딘</th><th>베네딕트</th><th>관찰</th></tr></thead><tbody>{group.tubes.map((t: any) => <tr key={t.temp}><td>{t.temp}℃</td><td><Swatch c={t.iodine} />{t.iodine}</td><td><Swatch c={t.benedict} />{t.benedict}</td><td>{t.obs}</td></tr>)}</tbody></table>{group.note && <div className="small">메모: {group.note}</div>}</div>}
      {cmp && <p><b>{KIND_LABEL.compare}:</b> {cmp.payload.text} (까닭: {cmp.payload.reasons.join(', ') || '없음'})</p>}
      {cer && <div><b>{KIND_LABEL.cer}:</b> <span className={cer.published ? 'ok' : 'warn'}>{cer.published ? '공개 승인됨' : '승인 대기'}</span><br />주장: {cer.payload.claim}<br />근거: {cer.payload.evidence.length}개<br />추론: {cer.payload.reasoning}</div>}
      {PCs.length > 0 && <p><b>{KIND_LABEL.peer_comment}:</b> {PCs.map((p, i) => <span key={i} className="chip">{p.targetName}에게 [{p.tag}] {p.text}</span>)}</p>}
      {rs.length === 0 && <p className="small">기록이 없습니다.</p>}
    </>
  );
}

/* ---------- 공개 승인 ---------- */
function Share({ recs, students, onToggle, onRefresh }: { recs: RecordRow[]; students: Student[]; onToggle: (id: string, v: boolean) => Promise<void>; onRefresh: () => Promise<void> }) {
  const cers = recs.filter(r => r.kind === 'cer');
  const nameOf = (sid: string) => { const s = students.find(x => x.id === sid); return s ? `${s.number}번 ${s.name}` : sid; };
  const comments = recs.filter(r => r.kind === 'peer_comment');
  return (
    <div className="card">
      <h3>결론(CER) 공개 승인 <button className="ghost" onClick={async () => { await onRefresh(); }}>새로고침</button></h3>
      <p className="note">승인한 학생의 결론만 학급 갤러리에 <b>이름과 함께</b> 공개됩니다. 승인 전에 내용을 확인하세요.</p>
      {cers.length === 0 && <p className="small">제출된 결론이 없습니다.</p>}
      {cers.map(r => (
        <div key={r.id} className="card" style={{ background: '#fbfdfc' }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <b>{nameOf(r.student_id)}</b>
            <span className={r.published ? 'ok' : 'warn'}>{r.published ? '공개 중' : '승인 대기'}</span>
          </div>
          <p><b>주장:</b> {r.payload.claim}</p>
          <p><b>추론:</b> {r.payload.reasoning}</p>
          <p className="small">근거 {r.payload.evidence.length}개 선택 · {new Date(r.created_at).toLocaleString()}</p>
          <button onClick={() => onToggle(r.id, !r.published)}>{r.published ? '공개 취소' : '공개 승인'}</button>
        </div>
      ))}
      <h3>동료 댓글 현황</h3>
      {comments.length === 0 && <p className="small">동료 댓글이 없습니다.</p>}
      {comments.map(c => {
        const tgt = cers.find(x => x.id === c.payload.targetId);
        return (
          <div key={c.id} className="card" style={{ background: '#fbfdfc' }}>
            <b>{nameOf(c.student_id)}</b> → {c.payload.targetName || (tgt ? nameOf(tgt.student_id) : '?')}의 결론 · [{c.payload.tag}] {c.payload.text}
            {tgt && !tgt.published && <div className="small">(대상 결론이 현재 비공개 상태입니다)</div>}
          </div>
        );
      })}
    </div>
  );
}

/* ---------- 모둠 실제 실험 ---------- */
function Groups({ groups }: { groups: GroupResult[] }) {
  return (
    <div className="card">
      <h3>모둠 실제 실험 결과</h3>
      {groups.length === 0 && <p className="small">저장된 모둠 기록이 없습니다.</p>}
      {groups.map(g => (
        <div key={g.id} className="card" style={{ background: '#fbfdfc' }}>
          <b>모둠 {g.group_code}</b> <span className="small">· 마지막 저장 {g.submitted_by ?? '-'} · {new Date(g.updated_at).toLocaleString()}</span>
          <table className="left"><thead><tr><th>온도</th><th>아이오딘</th><th>베네딕트</th><th>관찰</th></tr></thead>
            <tbody>{g.tubes.map((t: any) => <tr key={t.temp}><td>{t.temp}℃</td><td><Swatch c={t.iodine} />{t.iodine}</td><td><Swatch c={t.benedict} />{t.benedict}</td><td>{t.obs}</td></tr>)}</tbody></table>
          {g.note && <p className="small">메모: {g.note}</p>}
        </div>
      ))}
    </div>
  );
}

/* ---------- 급식 메뉴 ---------- */
function MenuEditor({ cls, onSave }: { cls: ClassInfo; onSave: (p: Partial<ClassInfo>) => Promise<void> }) {
  const [menu, setMenu] = useState(cls.menu);
  useEffect(() => setMenu(cls.menu), [cls.code]);
  const [name, setName] = useState('');
  const upd = (i: number, p: any) => setMenu(menu.map((m, j) => i === j ? { ...m, ...p } : m));
  return (
    <div className="card">
      <h3>우리 학교 급식 메뉴 (1차시 적용 활동)</h3>
      <p className="small">영양소는 메뉴의 <b>주된</b> 영양소만 표시합니다. (예: 제육볶음 → 단백질, 지방)</p>
      <table>
        <thead><tr><th>메뉴 이름</th>{NUTRIENTS.map(n => <th key={n}>{NUTRIENT_LABEL[n]}</th>)}<th></th></tr></thead>
        <tbody>
          {menu.map((m, i) => (
            <tr key={i}>
              <td><input value={m.name} onChange={e => upd(i, { name: e.target.value })} /></td>
              {NUTRIENTS.map(n => <td key={n} className={`cell ${m.nutrients.includes(n) ? 'on' : ''}`} onClick={() => upd(i, { nutrients: m.nutrients.includes(n) ? m.nutrients.filter(x => x !== n) : [...m.nutrients, n] })}>{m.nutrients.includes(n) ? 'O' : '—'}</td>)}
              <td><button className="ghost" onClick={() => setMenu(menu.filter((_, j) => j !== i))}>삭제</button></td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="row" style={{ marginTop: 8 }}>
        <input value={name} onChange={e => setName(e.target.value)} placeholder="메뉴 이름" style={{ maxWidth: 240 }} />
        <button className="ghost" onClick={() => { if (name.trim()) { setMenu([...menu, { name: name.trim(), nutrients: [] }]); setName(''); } }}>메뉴 추가</button>
      </div>
      <div className="row" style={{ marginTop: 8 }}>
        <button onClick={() => onSave({ menu: menu.filter(m => m.name.trim()) })}>메뉴 저장</button>
        <button className="ghost" onClick={() => setMenu(DEFAULT_MENU)}>예시로 되돌리기</button>
      </div>
    </div>
  );
}

/* ---------- 루브릭 ---------- */
function RubricEditor({ cls, onSave }: { cls: ClassInfo; onSave: (p: Partial<ClassInfo>) => Promise<void> }) {
  const [rubric, setRubric] = useState<RubricItem[]>(cls.rubric);
  useEffect(() => setRubric(cls.rubric), [cls.code]);
  const upd = (i: number, p: Partial<RubricItem>) => setRubric(rubric.map((r, j) => i === j ? { ...r, ...p } : r));
  return (
    <div className="card">
      <h3>루브릭 (교사 수정 가능)</h3>
      <p className="small">각 준거 4수준(1수준이 가장 낮음). 학생 화면에는 보이지 않습니다.</p>
      {rubric.map((r, i) => (
        <div key={r.key} className="card" style={{ background: '#fbfdfc' }}>
          <label>준거 이름</label><input value={r.label} onChange={e => upd(i, { label: e.target.value })} />
          {r.levels.map((lv, j) => <div key={j}><label>{j + 1}수준 설명</label><input value={lv} onChange={e => upd(i, { levels: r.levels.map((x, k) => k === j ? e.target.value : x) })} /></div>)}
        </div>
      ))}
      <div className="row">
        <button onClick={() => onSave({ rubric })}>루브릭 저장</button>
        <button className="ghost" onClick={() => setRubric(DEFAULT_RUBRIC)}>기본 루브릭으로 되돌리기</button>
      </div>
    </div>
  );
}

/* ---------- 내보내기 ---------- */
function csvCell(v: any) { const s = String(v ?? '').replace(/\r?\n/g, ' '); return `"${s.replace(/"/g, '""')}"`; }
export function buildCsv(cls: ClassInfo, students: Student[], recs: RecordRow[], groups: GroupResult[], scores: Score[]) {
  const head = ['번호', '이름', '진행단계수', ...STEPS.map(s => s.label), '가상시행수', '변인통제시행수', '예측적중시행수', '효소최적온도예측', '급식영양소예측', 'CER주장', 'CER근거수', 'CER공개',
    ...cls.rubric.flatMap(r => [`${r.label} 수준`, `${r.label} 메모`]), '종합메모',
    '소화관순서이유', '예측이유', '예측비교설명', '급식적용서술', '효소가설', '시뮬해석결론', '실제실험차이예상', '비교서술', 'CER추론'];
  const rows = students.map(s => {
    const rs = recs.filter(r => r.student_id === s.id);
    const L = (k: RecordRow['kind']) => [...rs].reverse().find(r => r.kind === k)?.payload ?? {};
    const st = simStats(rs);
    const sc = (k: string) => scores.find(x => x.student_id === s.id && x.rubric_key === k);
    return [s.number, s.name, progress(rs), ...STEPS.map(step => step.check(rs) ? 'O' : 'X'), st.runs, st.controlled, st.predHit,
      L('predict_enzyme').optTemp != null ? `${L('predict_enzyme').optTemp}℃(${L('predict_enzyme').optTempCorrect ? '정답' : '오답'})` : '',
      L('meal').total ? `${L('meal').score}/${L('meal').total}` : '', L('cer').claim ?? '', L('cer').evidence?.length ?? '', L('cer').submitted ? (rs.find(r => r.kind === 'cer')?.published ? 'O' : '대기') : '',
      ...cls.rubric.flatMap(r => { const x = sc(r.key); return [x ? x.level + 1 : '', x?.memo ?? '']; }),
      sc('overall')?.memo ?? '', L('order').reason ?? '', L('predict_tract').why ?? '', L('explain_tract').explain ?? '', L('meal').nut?.why ?? '', L('predict_enzyme').hypo ?? '', L('sim_reflect').concl ?? '', L('real_plan').diff ?? '', L('compare').text ?? '', L('cer').reasoning ?? ''];
  });
  const groupHead = ['모둠코드', '온도', '아이오딘색', '베네딕트색', '관찰', '모둠메모', '마지막저장자'];
  const groupRows = groups.flatMap(g => g.tubes.map((t: any) => [g.group_code, `${t.temp}℃`, t.iodine, t.benedict, t.obs, g.note, g.submitted_by ?? '']));
  return '\uFEFF' + [[head, ...rows].map(r => r.map(csvCell).join(',')).join('\r\n'), '', [groupHead, ...groupRows].map(r => r.map(csvCell).join(',')).join('\r\n')].join('\r\n');
}
function Export({ cls, students, recs, groups, scores }: { cls: ClassInfo; students: Student[]; recs: RecordRow[]; groups: GroupResult[]; scores: Score[] }) {
  function download() {
    const blob = new Blob([buildCsv(cls, students, recs, groups, scores)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${cls.name}_소화탐구_기록.csv`; a.click(); URL.revokeObjectURL(a.href);
  }
  return (
    <div className="card">
      <h3>CSV 내보내기 (Excel 호환)</h3>
      <p>학생별 활동 요약·서술 기록·루브릭 평가·종합 메모와 모둠 실제 실험 결과가 한 파일에 들어 있습니다. 생기부 작성 시 참고 자료로 활용하세요.</p>
      <p className="small">학생 {students.length}명 · 기록 {recs.length}건 · 모둠 {groups.length}개 · 평가 {scores.length}건</p>
      <button disabled={students.length === 0} onClick={download}>CSV 다운로드</button>
    </div>
  );
}
