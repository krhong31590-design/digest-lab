import { useMemo, useState } from 'react';
import { useStudent, has } from './context';
import {
  TEMPS, PHS, ENZYMES, TIMES, BASE, IODINE_COLORS, BENEDICT_COLORS, VAR_LABEL,
  starchRemaining, iodineColor, benedictColor, changedVars,
} from '../science/model';
import type { Cond, Variable } from '../science/model';
import { Swatch, Tube, minChars } from '../ui';

export const MAX_RUNS = 8;
const DEG = ['거의 분해되지 않음', '일부 분해됨', '많이 분해됨'] as const;
export function degOf(remaining: number) { return remaining >= 0.7 ? 0 : remaining >= 0.3 ? 1 : 2; }
export const ALL_VARS: Variable[] = ['temp', 'ph', 'enz'];

function condLabel(c: Cond) {
  return `온도 ${c.temp}℃ · pH ${c.ph} · 아밀레이스 ${c.enz === 0 ? '없음(증류수)' : c.enz + '방울'} · ${c.time}분`;
}

/* ---------- 1. 예측·실험 설계 ---------- */
function StepPredict() {
  const { records, save } = useStudent();
  const saved = [...records].reverse().find(r => r.kind === 'predict_enzyme');
  const [hypo, setHypo] = useState(saved?.payload.hypo ?? '');
  const [iv, setIv] = useState<Variable>(saved?.payload.iv ?? 'temp');
  const [controls, setControls] = useState<Variable[]>(saved?.payload.controls ?? []);
  const [optTemp, setOptTemp] = useState<number>(saved?.payload.optTemp ?? -1);
  const [done, setDone] = useState(!!saved);
  const toggleC = (v: Variable) => !done && setControls(controls.includes(v) ? controls.filter(x => x !== v) : [...controls, v]);
  const expectedControls = ALL_VARS.filter(v => v !== iv);
  const controlsOk = controls.length === expectedControls.length && expectedControls.every(v => controls.includes(v));

  return (
    <div className="card">
      <h3>1단계 · 실험 설계와 예측 (시뮬레이션 잠김)</h3>
      <p>우리는 <b>아밀레이스가 녹말을 분해하는 정도</b>를 아이오딘 용액(녹말이 남으면 청남색)과 베네딕트 용액(엿당·포도당이 생기면 황적색)으로 확인합니다.</p>
      <label>이 실험에서 내가 직접 바꿀 변인(독립변인) 하나를 고르세요.</label>
      <div className="row">{ALL_VARS.map(v => <button key={v} className={iv === v ? '' : 'ghost'} disabled={done} onClick={() => setIv(v)}>{VAR_LABEL[v]}</button>)}</div>
      <label>그렇다면 나머지 변인 중 이 실험에서 <b>같게 유지해야 할 변인(통제변인)</b>을 모두 고르세요.</label>
      <div className="row">{ALL_VARS.map(v => <button key={v} className={controls.includes(v) ? '' : 'ghost'} disabled={done} onClick={() => toggleC(v)}>{controls.includes(v) ? '✔ ' : ''}{VAR_LABEL[v]}</button>)}</div>
      {controls.length > 0 && <p className={controlsOk ? 'ok' : 'warn'}>{controlsOk ? '✔ 통제변인을 정확히 골랐습니다.' : (controls.includes(iv) ? '✘ 직접 바꿀 변인은 통제변인이 아닙니다.' : '✘ 통제해야 할 변인이 더 있습니다.')}</p>}
      <label>아밀레이스가 가장 활발하게 작용할 것 같은 온도를 고르세요.</label>
      <div className="row">{TEMPS.map(t => <button key={t} className={optTemp === t ? '' : 'ghost'} disabled={done} onClick={() => setOptTemp(t)}>{t}℃</button>)}</div>
      <label>내 예측(가설)을 근거와 함께 쓰세요. (20자 이상)</label>
      <textarea value={hypo} onChange={e => setHypo(e.target.value)} disabled={done} placeholder="예: 사람의 체온과 비슷한 37℃에서 아밀레이스가 가장 활발하게 작용할 것이다. 왜냐하면…" />
      {!done
        ? <button disabled={!controlsOk || optTemp < 0 || !minChars(hypo, 20)} onClick={async () => { await save('predict_enzyme', { iv, controls, optTemp, hypo, optTempCorrect: optTemp === 37 }); setDone(true); }}>예측 제출하고 시뮬레이션 열기</button>
        : <p className="ok">예측이 저장되었습니다. 이제 시뮬레이션으로 확인해 보세요.</p>}
    </div>
  );
}

/* ---------- 2. 가상 실험실 ---------- */
function StepSim() {
  const { records, save } = useStudent();
  const runs = useMemo(() => records.filter(r => r.kind === 'sim_run').map(r => r.payload as any), [records]);
  const [c, setC] = useState<Cond>({ ...BASE });
  const [pred, setPred] = useState<number | null>(null);
  const [reveal, setReveal] = useState<any>(null);
  const prev: Cond | null = runs.length ? runs[runs.length - 1].cond : null;
  const changed = prev ? changedVars(prev, c) : [];
  const controlled = changed.length <= 1;
  const left = MAX_RUNS - runs.length;

  async function run() {
    if (pred === null || left <= 0) return;
    const rem = starchRemaining(c);
    const payload = {
      cond: c, predicted: pred, observed: degOf(rem), remaining: rem,
      iodine: iodineColor(rem), benedict: benedictColor(rem), changed, controlled, n: runs.length + 1,
    };
    setReveal(payload);
    setPred(null); // 다음 시행도 새로 예측해야 함
    await save('sim_run', payload);
  }

  const sel = (label: string, opts: number[], val: number, set: (v: number) => void, fmt: (v: number) => string) => (
    <div style={{ margin: '8px 0' }}>
      <label style={{ margin: 0 }}>{label}</label>
      <div className="row">{opts.map(o => <button key={o} className={val === o ? '' : 'ghost'} disabled={left <= 0} onClick={() => { set(o); setReveal(null); }}>{fmt(o)}</button>)}</div>
    </div>
  );

  return (
    <>
      <div className="card">
        <h3>2단계 · 가상 실험실 (시행 {runs.length}/{MAX_RUNS}회)</h3>
        <p className="note">🔬 <b>자원 제한</b>: 시약과 시간이 정해져 있어 시뮬레이션은 최대 {MAX_RUNS}회만 시행할 수 있습니다. 시행 전에 반드시 <b>예측</b>해야 합니다.</p>
        {sel('온도 (시험관을 담근 물의 온도)', TEMPS, c.temp, v => setC({ ...c, temp: v }), v => `${v}℃`)}
        {sel('pH (녹말 용액에 섞은 용액)', PHS, c.ph, v => setC({ ...c, ph: v }), v => `pH ${v}`)}
        {sel('아밀레이스 용액 양 (0 = 증류수 대조군)', ENZYMES, c.enz, v => setC({ ...c, enz: v }), v => v === 0 ? '없음(증류수)' : `${v}방울`)}
        {sel('반응 시간 (충분히 섞은 뒤)', TIMES, c.time, v => setC({ ...c, time: v }), v => `${v}분`)}
        {prev && left > 0 && !reveal && (
          <p className={controlled ? 'small' : 'warn'}>
            이전 시행과 비교해 바뀐 변인: {changed.length ? changed.map(v => VAR_LABEL[v as Variable] ?? '반응 시간').join(', ') : '없음'}
            {changed.length > 1 && ' → 변인이 2개 이상 달라졌습니다! 이대로 시행하면 변인 통제가 되지 않아 결과를 비교할 수 없습니다. (그래도 시행은 가능하며 기록에 남습니다)'}
          </p>
        )}
        {left > 0 ? (
          <>
            <label>시행 전 예측: 이 조건에서 녹말은 얼마나 분해될까요?</label>
            <div className="row">{DEG.map((d, i) => <button key={d} className={pred === i ? '' : 'ghost'} onClick={() => { setPred(i); setReveal(null); }}>{d}</button>)}</div>
            <div className="row" style={{ marginTop: 10 }}>
              <button disabled={pred === null} onClick={run}>시행하기 (1회 소모)</button>
              <span className="small">남은 시행 {left}회</span>
            </div>
          </>
        ) : <p className="warn">시행 횟수를 모두 사용했습니다. 아래 결과를 해석하세요.</p>}
        {reveal && (
          <div className="card" style={{ background: '#f3fbf6' }}>
            <b>시행 결과</b>
            <div className="row" style={{ margin: '8px 0', alignItems: 'flex-end' }}>
              <Tube c={reveal.iodine} label="아이오딘" /><Tube c={reveal.benedict} label="베네딕트(가열 후)" />
            </div>
            <table className="left">
              <tbody>
                <tr><th>남은 녹말</th><td>{Math.round(reveal.remaining * 100)}%</td></tr>
                <tr><th>아이오딘 반응</th><td><Swatch c={reveal.iodine} />{reveal.iodine}</td></tr>
                <tr><th>베네딕트 반응</th><td><Swatch c={reveal.benedict} />{reveal.benedict}</td></tr>
                <tr><th>내 예측</th><td>{DEG[reveal.predicted]} → <span className={reveal.predicted === reveal.observed ? 'ok' : 'bad'}>{reveal.predicted === reveal.observed ? '예측 일치' : '예측과 다름'}</span></td></tr>
                <tr><th>변인 통제</th><td className={reveal.controlled ? 'ok' : 'warn'}>{reveal.controlled ? '통제됨(1개 변인만 다름)' : '통제 안 됨(2개 이상 변인 다름)'}</td></tr>
              </tbody>
            </table>
            <p className="small">※ 모델 단순화: 녹말이 남아 있으면 아이오딘은 청남색, 분해되어 생긴 엿당이 충분하면 베네딕트 반응은 황적색 쪽으로 변합니다. 반응 시간이 길수록, 조건이 최적에 가까울수록 분해가 더 진행됩니다.</p>
          </div>
        )}
      </div>
      {runs.length > 0 && (
        <div className="card">
          <h3>내 시행 기록</h3>
          <table className="left">
            <thead><tr><th>#</th><th>조건</th><th>예측</th><th>결과</th><th>아이오딘</th><th>통제</th></tr></thead>
            <tbody>
              {runs.map(r => (
                <tr key={r.n}><td>{r.n}</td><td>{condLabel(r.cond)}</td><td>{DEG[r.predicted]}</td><td>{DEG[r.observed]}</td>
                  <td><Swatch c={r.iodine} />{r.iodine}</td><td className={r.controlled ? 'ok' : 'warn'}>{r.controlled ? 'O' : 'X'}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

/* ---------- 3. 해석 ---------- */
function StepReflect() {
  const { records, save } = useStudent();
  const runs = records.filter(r => r.kind === 'sim_run').map(r => r.payload as any);
  const saved = [...records].reverse().find(r => r.kind === 'sim_reflect');
  const [best, setBest] = useState<number>(saved?.payload.bestRun ?? -1);
  const [q1, setQ1] = useState<number>(saved?.payload.q1 ?? -1);
  const [concl, setConcl] = useState(saved?.payload.concl ?? '');
  const [done, setDone] = useState(!!saved);
  const controlledRuns = runs.filter(r => r.controlled);
  const canOpen = runs.length >= 3 && controlledRuns.length >= runs.length - 1;

  if (!canOpen) return <div className="card"><h3>3단계 · 결과 해석</h3><p className="note">시뮬레이션을 <b>3회 이상</b> 시행하고, 대부분의 시행에서 <b>변인을 1개만</b> 바꿔야 해석 단계가 열립니다. (현재 {runs.length}회 시행)</p></div>;

  return (
    <div className="card">
      <h3>3단계 · 결과 해석</h3>
      <label>내 시행 중 녹말이 <b>가장 많이 분해된</b> 시행은?</label>
      <div className="row">{runs.map(r => <button key={r.n} className={best === r.n ? '' : 'ghost'} disabled={done} onClick={() => setBest(r.n)}>시행 {r.n}</button>)}</div>
      <label>아이오딘 용액을 넣었더니 <b>황갈색</b>이 나왔다. 이것이 뜻하는 것은?</label>
      {['녹말이 거의 남아 있지 않고 분해되었다', '녹말이 아주 많이 남아 있다', '단백질이 분해되었다', '아밀레이스가 변성되었다'].map((t, i) => (
        <div key={i}><button className={q1 === i ? '' : 'ghost'} disabled={done} onClick={() => setQ1(i)}>{t}</button></div>
      ))}
      <label>내 시행 번호(예: 시행 2, 시행 4)를 근거로 들어, 온도·pH·효소 양이 아밀레이스의 작용에 어떤 영향을 주는지 쓰세요. (30자 이상)</label>
      <textarea value={concl} onChange={e => setConcl(e.target.value)} disabled={done} />
      {!done
        ? <button disabled={best < 0 || q1 < 0 || !minChars(concl, 30)} onClick={async () => {
          const bestRun = runs.find(r => r.n === best)!;
          await save('sim_reflect', { bestRun: best, bestCorrect: degOf(starchRemaining(bestRun.cond)) === 2 && bestRun.controlled, q1, q1Correct: q1 === 0, concl });
          setDone(true);
        }}>제출</button>
        : <p className="ok">제출 완료</p>}
    </div>
  );
}

/* ---------- 4. 실제 실험(모둠) ---------- */
const REAL_TEMPS = [0, 20, 37, 50, 70, 90];
function StepReal() {
  const { records, groups, student, save, saveGroup } = useStudent();
  const plan = [...records].reverse().find(r => r.kind === 'real_plan');
  const [gc, setGc] = useState<string>(plan?.payload.groupCode ?? `${student.number}`);
  const [checks, setChecks] = useState<string[]>(plan?.payload.controls ?? []);
  const [diff, setDiff] = useState(plan?.payload.diff ?? '');
  const [planDone, setPlanDone] = useState(!!plan);
  const group = groups.find(g => g.group_code === gc);
  const [tubes, setTubes] = useState<any[]>(group?.tubes ?? []);
  const [note, setNote] = useState(group?.note ?? '');
  const [savedMsg, setSavedMsg] = useState('');
  const CONTROL_ITEMS = ['녹말 용액의 양과 농도', '아밀레이스 용액의 양', '반응 시간', '온도 외의 조건(pH 등)', '시험관을 충분히 흔들어 섞기'];

  function loadGroup() {
    const g = groups.find(x => x.group_code === gc);
    setTubes(g?.tubes ?? []); setNote(g?.note ?? '');
  }
  function addTube(t: number) {
    if (tubes.some(x => x.temp === t)) return;
    setTubes([...tubes, { temp: t, iodine: '', benedict: '', obs: '' }].sort((a, b) => a.temp - b.temp));
  }
  function upd(i: number, k: string, v: string) { setTubes(tubes.map((x, j) => j === i ? { ...x, [k]: v } : x)); }
  const tubesValid = tubes.length >= 2 && tubes.length <= 3 && tubes.every(t => t.iodine && t.benedict);

  return (
    <>
      <div className="card">
        <h3>4단계 · 실제 실험 설계 (개인)</h3>
        <p>교실에서 <b>녹말 용액 + 아밀레이스 용액</b>을 여러 온도에서 반응시킨 뒤 아이오딘 반응과 베네딕트 반응으로 확인합니다. (베네딕트 반응은 가열이 필요하며, 실제 실험에서는 안전 장갑과 보안경을 착용합니다.)</p>
        <label>모둠 코드 (선생님이 지정한 모둠 번호/이름)</label>
        <div className="row"><input style={{ maxWidth: 160 }} value={gc} onChange={e => { setGc(e.target.value); setSavedMsg(''); }} disabled={planDone} /><button className="ghost" onClick={loadGroup}>모둠 기록 불러오기</button></div>
        <label>실제 실험에서 내가 같게 유지할(통제할) 조건을 모두 고르세요.</label>
        {CONTROL_ITEMS.map(t => (
          <div key={t}><button className={checks.includes(t) ? '' : 'ghost'} disabled={planDone} onClick={() => setChecks(checks.includes(t) ? checks.filter(x => x !== t) : [...checks, t])}>{checks.includes(t) ? '✔ ' : ''}{t}</button></div>
        ))}
        <label>실제 실험 결과가 시뮬레이션과 똑같이 나오지 않을 수 있는 까닭은? (15자 이상)</label>
        <textarea value={diff} onChange={e => setDiff(e.target.value)} disabled={planDone} placeholder="예: 실제 실험에서는 온도를 정확히 유지하기 어렵고, 녹말 용액의 농도나 효소의 활성이 시뮬레이션과 다를 수 있다." />
        {!planDone
          ? <button disabled={checks.length === 0 || !minChars(diff, 15)} onClick={async () => { await save('real_plan', { groupCode: gc.trim(), controls: checks, diff }); setPlanDone(true); }}>설계 제출</button>
          : <p className="ok">제출 완료 (모둠 코드: {plan?.payload.groupCode})</p>}
      </div>

      <div className="card">
        <h3>5단계 · 모둠 실제 실험 결과 입력 (공동 기록)</h3>
        <p className="note">실제 실험 결과는 시뮬레이션과 <b>별도의 자료</b>로 저장됩니다. 모둠 코드가 같으면 같은 모둠 기록을 함께 편집합니다.</p>
        <div className="row">
          <span>온도 조건 추가:</span>
          {REAL_TEMPS.map(t => <button key={t} className="ghost" disabled={tubes.some(x => x.temp === t) || tubes.length >= 3} onClick={() => addTube(t)}>{t}℃</button>)}
        </div>
        {tubes.map((t, i) => (
          <div key={t.temp} className="card" style={{ background: '#fbfdfc' }}>
            <b>{t.temp}℃</b>
            <div className="row" style={{ alignItems: 'flex-end' }}>
              <div><label>아이오딘 용액 색</label><select value={t.iodine} onChange={e => upd(i, 'iodine', e.target.value)}><option value="">-- 선택 --</option>{IODINE_COLORS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
              <div><label>베네딕트 반응 색(가열 후)</label><select value={t.benedict} onChange={e => upd(i, 'benedict', e.target.value)}><option value="">-- 선택 --</option>{BENEDICT_COLORS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
              {t.iodine && <div className="row"><Tube c={t.iodine} label="아이오딘" />{t.benedict && <Tube c={t.benedict} label="베네딕트" />}</div>}
            </div>
            <label>관찰한 점 (예: 37℃에서만 황갈색, 70℃ 이상은 청남색 유지)</label>
            <input value={t.obs} onChange={e => upd(i, 'obs', e.target.value)} />
          </div>
        ))}
        <label>모둠 전체 메모</label>
        <textarea value={note} onChange={e => setNote(e.target.value)} />
        <button disabled={!tubesValid || !gc.trim()} onClick={async () => { await saveGroup(gc.trim(), tubes, note); setSavedMsg('모둠 기록이 저장되었습니다.'); }}>
          모둠 기록 저장 (2~3개 온도 조건 입력)
        </button>
        {savedMsg && <p className="ok">{savedMsg}</p>}
        {group && <p className="small">마지막 저장: {group.submitted_by ?? '-'} · {new Date(group.updated_at).toLocaleString()}</p>}
      </div>
    </>
  );
}

export default function Lesson2() {
  const { records } = useStudent();
  const [step, setStep] = useState(0);
  const steps = ['예측·설계', '가상 실험실', '결과 해석', '실제 실험'];
  const flags = [has(records, 'predict_enzyme'), has(records, 'sim_reflect'), has(records, 'sim_reflect'), has(records, 'real_plan')];
  const simCount = records.filter(r => r.kind === 'sim_run').length;
  return (
    <>
      <div className="tabs">
        {steps.map((s, i) => <button key={s} className={step === i ? 'on' : ''} onClick={() => setStep(i)}>{flags[i] ? '✔ ' : ''}{i + 1}. {s}{i === 1 ? ` (${simCount}/${MAX_RUNS})` : ''}</button>)}
      </div>
      {step === 0 && <StepPredict />}
      {step === 1 && <StepSim />}
      {step === 2 && <StepReflect />}
      {step === 3 && <StepReal />}
    </>
  );
}
