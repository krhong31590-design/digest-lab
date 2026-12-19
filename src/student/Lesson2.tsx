import { useEffect, useMemo, useRef, useState } from 'react';
import { useStudent, has } from './context';
import {
  TEMPS, PHS, ENZYMES, TIMES, BASE, IODINE_COLORS, BENEDICT_COLORS, VAR_LABEL, DETECTION_LEGEND,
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

/** 영양소 검출 반응별 양성 색 안내 */
function DetectionLegend() {
  return (
    <div className="detect-legend">
      {DETECTION_LEGEND.map(d => (
        <div key={d.nutrient} className="detect-item">
          <span className="swatch" style={{ background: d.hex }} />
          <div>
            <b>{d.nutrient}</b>
            <div className="small">{d.test} → {d.color}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

/** 조건에 따른 교정 피드백(오개념 설명 포함) */
function condFeedback(c: Cond, remaining: number): string[] {
  const out: string[] = [];
  if (c.enz === 0) out.push('아밀레이스를 넣지 않으면(증류수) 녹말이 거의 그대로 남습니다. 효소가 있어야 녹말이 분해된다는 것을 보여 주는 대조군입니다.');
  if (c.temp >= 70) out.push(`${c.temp}℃처럼 높은 온도에서는 아밀레이스가 변성되어 작용하지 못합니다. 온도를 다시 낮춰도 활성이 되살아나지 않습니다.`);
  else if (c.temp <= 20) out.push(`${c.temp}℃처럼 낮은 온도에서는 효소가 파괴(변성)된 것이 아니라 작용이 매우 느려집니다.`);
  if (c.ph <= 3 || c.ph >= 9) out.push(`pH ${c.ph}처럼 아밀레이스가 가장 활발하게 작용하는 중성 부근(pH 약 7)에서 멀어지면 활성이 떨어집니다.`);
  if (c.temp === 37 && c.ph === 7 && c.enz > 0 && c.time >= 10) out.push('37℃, 중성 부근은 사람의 아밀레이스가 가장 활발하게 작용하는 조건입니다.');
  if (c.enz > 0 && c.temp < 70 && c.ph >= 5 && c.ph <= 9 && remaining >= 0.7) out.push('이 조건에서는 분해가 거의 일어나지 않았습니다. 조건을 하나씩만 바꾸어 비교해 보세요.');
  return out;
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
      <p>우리는 <b>아밀레이스가 녹말을 분해하는 정도</b>를 아이오딘-아이오딘화 칼륨 용액(녹말이 남으면 청람색)과 베네딕트 용액(엿당·포도당이 생기면 황적색)으로 확인합니다.</p>
      <DetectionLegend />
      <label>이 실험에서 내가 직접 바꿀 변인(독립변인) 하나를 고르세요.</label>
      <div className="row">{ALL_VARS.map(v => <button key={v} className={iv === v ? '' : 'ghost'} disabled={done} onClick={() => setIv(v)}>{VAR_LABEL[v]}</button>)}</div>
      <label>그렇다면 나머지 변인 중 이 실험에서 <b>같게 유지해야 할 변인(통제변인)</b>을 모두 고르세요.</label>
      <div className="row">{ALL_VARS.map(v => <button key={v} className={controls.includes(v) ? '' : 'ghost'} disabled={done} onClick={() => toggleC(v)}>{controls.includes(v) ? '✔ ' : ''}{VAR_LABEL[v]}</button>)}</div>
      {controls.length > 0 && <p className={controlsOk ? 'ok' : 'warn'}>{controlsOk ? '✔ 통제변인을 정확히 골랐습니다.' : (controls.includes(iv) ? '✘ 직접 바꿀 변인은 통제변인이 아닙니다.' : '✘ 통제해야 할 변인이 더 있습니다.')}</p>}
      <label>아밀레이스가 가장 활발하게 작용할 것 같은 온도를 고르세요.</label>
      <div className="row">{TEMPS.map(t => <button key={t} className={optTemp === t ? '' : 'ghost'} disabled={done} onClick={() => setOptTemp(t)}>{t}℃</button>)}</div>
      <label>내 예측(가설)을 근거와 함께 쓰세요. (20자 이상)</label>
      <textarea value={hypo} onChange={e => setHypo(e.target.value)} disabled={done} placeholder="(힌트: 체온, 37℃, 아밀레이스, 활발, 변성)" />
      <p className="small" style={{ marginTop: 4 }}>현재 {hypo.trim().length}자 · 20자 이상 입력하면 제출할 수 있어요.</p>
      {!done
        ? <button disabled={!controlsOk || optTemp < 0 || !minChars(hypo, 20)} onClick={async () => { await save('predict_enzyme', { iv, controls, optTemp, hypo, optTempCorrect: optTemp === 37 }); setDone(true); }}>예측 제출하고 시뮬레이션 열기</button>
        : <p className="ok">예측이 저장되었습니다. 이제 시뮬레이션으로 확인해 보세요.</p>}
    </div>
  );
}

/* ---------- 2. 가상 실험실 ---------- */
function StepSim({ onNext }: { onNext: () => void }) {
  const { records, save } = useStudent();
  const runs = useMemo(() => records.filter(r => r.kind === 'sim_run').map(r => r.payload as any), [records]);
  const predEnz = [...records].reverse().find(r => r.kind === 'predict_enzyme');
  const hypo = predEnz?.payload?.hypo as string | undefined;
  const hypoIv = predEnz?.payload?.iv as Variable | undefined;
  const hypoControls = (predEnz?.payload?.controls ?? []) as Variable[];
  const hypoOptTemp = predEnz?.payload?.optTemp as number | undefined;
  const [c, setC] = useState<Cond>({ ...BASE });
  const [pred, setPred] = useState<number | null>(null);
  const [reveal, setReveal] = useState<any>(null);
  const prev: Cond | null = runs.length ? runs[runs.length - 1].cond : null;
  const changed = prev ? changedVars(prev, c) : [];
  const controlled = changed.length <= 1;
  const left = MAX_RUNS - runs.length;
  const [loading, setLoading] = useState(false);
  const [loadStep, setLoadStep] = useState(0);
  const timers = useRef<number[]>([]);
  useEffect(() => () => { timers.current.forEach(id => window.clearTimeout(id)); }, []);

  function run() {
    if (pred === null || left <= 0 || !predEnz || loading) return;
    const cond: Cond = { ...c };
    const predicted = pred;
    const n = runs.length + 1;
    const wasControlled = controlled;
    const changedAtRun = changed;
    setLoading(true); setLoadStep(0); setReveal(null); setPred(null); // 다음 시행도 새로 예측해야 함
    timers.current.forEach(id => window.clearTimeout(id));
    timers.current = [
      window.setTimeout(() => setLoadStep(1), 600),
      window.setTimeout(() => setLoadStep(2), 1200),
      window.setTimeout(async () => {
        const rem = starchRemaining(cond);
        const payload = {
          cond, predicted, observed: degOf(rem), remaining: rem,
          iodine: iodineColor(rem), benedict: benedictColor(rem), changed: changedAtRun, controlled: wasControlled, n,
        };
        try {
          await save('sim_run', payload);
          setReveal(payload);
        } finally {
          setLoading(false);
        }
      }, 1900),
    ];
  }

  const sel = (label: string, opts: number[], val: number, set: (v: number) => void, fmt: (v: number) => string) => (
    <div style={{ margin: '8px 0' }}>
      <label style={{ margin: 0 }}>{label}</label>
      <div className="row">{opts.map(o => <button key={o} className={val === o ? '' : 'ghost'} disabled={left <= 0 || loading} onClick={() => { set(o); setReveal(null); }}>{fmt(o)}</button>)}</div>
    </div>
  );

  return (
    <>
      <div className="card">
        <h3>2단계 · 가상 실험실 (시행 {runs.length}/{MAX_RUNS}회)</h3>
        {predEnz ? (
          <div className="note info">
            <div className="eyebrow">1단계에서 세운 내 가설</div>
            <div style={{ fontWeight: 600, color: 'var(--ink)', margin: '4px 0' }}>“{hypo}”</div>
            <div className="row">
              {hypoIv && <span className="chip blue">바꿀 변인: {VAR_LABEL[hypoIv]}</span>}
              {hypoControls.length > 0 && <span className="chip">통제변인: {hypoControls.map(v => VAR_LABEL[v]).join(', ')}</span>}
              {hypoOptTemp != null && <span className="chip green">예상 최적 온도: {hypoOptTemp}℃</span>}
            </div>
            <div style={{ marginTop: 6 }}>
              <b>가설을 확인하려면?</b>{' '}
              {hypoIv === 'temp' && '온도만 바꾸고 pH·아밀레이스 양·반응 시간은 같게 유지하면서 여러 온도에서 시행해 비교하세요.'}
              {hypoIv === 'ph' && 'pH만 바꾸고 온도·아밀레이스 양·반응 시간은 같게 유지하면서 여러 pH에서 시행해 비교하세요.'}
              {hypoIv === 'enz' && '아밀레이스 양만 바꾸고 온도·pH·반응 시간은 같게 유지하면서 여러 양에서 시행해 비교하세요.'}
              {hypoOptTemp != null && <> 예상 최적 온도({hypoOptTemp}℃)와 다른 온도에서의 결과도 비교해 보세요.</>}
              {hypoOptTemp != null && TEMPS.includes(hypoOptTemp) && (
                <>
                  {' '}
                  <button className="ghost sm" disabled={loading} onClick={() => { setC({ ...c, temp: hypoOptTemp }); setReveal(null); }}>예측한 {hypoOptTemp}℃로 조건 맞추기</button>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="note warnbox">1단계에서 <b>예측(가설)</b>을 먼저 작성·제출하면 그 가설이 여기에 표시되고, 가설을 확인하는 실험을 할 수 있습니다.</div>
        )}
        <p className="note">🔬 <b>자원 제한</b>: 시약과 시간이 정해져 있어 시뮬레이션은 최대 {MAX_RUNS}회만 시행할 수 있습니다. 시행 전에 반드시 <b>예측</b>해야 합니다.</p>
        {sel('온도 (시험관을 담근 물의 온도)', TEMPS, c.temp, v => setC({ ...c, temp: v }), v => `${v}℃`)}
        {sel('pH (녹말 용액에 섞은 용액)', PHS, c.ph, v => setC({ ...c, ph: v }), v => `pH ${v}`)}
        {sel('아밀레이스 용액 양 (0 = 증류수 대조군)', ENZYMES, c.enz, v => setC({ ...c, enz: v }), v => v === 0 ? '없음(증류수)' : `${v}방울`)}
        {sel('반응 시간 (충분히 섞은 뒤)', TIMES, c.time, v => setC({ ...c, time: v }), v => `${v}분`)}
        {prev && left > 0 && !reveal && !loading && (
          <p className={controlled ? 'small' : 'warn'}>
            이전 시행과 비교해 바뀐 변인: {changed.length ? changed.map(v => VAR_LABEL[v as Variable] ?? '반응 시간').join(', ') : '없음'}
            {changed.length > 1 && ' → 변인이 2개 이상 달라졌습니다! 이대로 시행하면 변인 통제가 되지 않아 결과를 비교할 수 없습니다. (그래도 시행은 가능하며 기록에 남습니다)'}
          </p>
        )}
        {left > 0 ? (
          <>
            <label>시행 전 예측: 이 조건에서 녹말은 얼마나 분해될까요?</label>
            <div className="row">{DEG.map((d, i) => <button key={d} className={pred === i ? '' : 'ghost'} disabled={loading} onClick={() => { setPred(i); setReveal(null); }}>{d}</button>)}</div>
            <div className="row" style={{ marginTop: 10 }}>
              <button disabled={pred === null || !predEnz || loading} onClick={run}>{loading ? '실험 진행 중…' : '시행하기 (1회 소모)'}</button>
              <span className="small">남은 시행 {left}회</span>
              {!predEnz && <span className="small">1단계에서 예측(가설)을 먼저 제출하세요.</span>}
            </div>
          </>
        ) : (
          <div className="note good">
            <b>시행을 {MAX_RUNS}회 모두 마쳤습니다.</b> 이제 시행 결과를 해석해 보세요.{' '}
            <button className="sm" onClick={onNext}>결과 해석으로 넘어가기</button>
          </div>
        )}
        {loading && (
          <div className="card-soft sim-loading">
            <div className="flask-scene" aria-hidden="true">
              <svg className="flask-svg" viewBox="0 0 120 140">
                <defs>
                  <clipPath id="flaskClip">
                    <path d="M50 12 h20 v34 l29 63 a8 8 0 0 1 -7 12 h-64 a8 8 0 0 1 -7 -12 l29 -63 z" />
                  </clipPath>
                </defs>
                <g className="flask-move">
                  <path className="flask-glass" d="M50 12 h20 v34 l29 63 a8 8 0 0 1 -7 12 h-64 a8 8 0 0 1 -7 -12 l29 -63 z" />
                  <g clipPath="url(#flaskClip)">
                    <rect className="flask-liquid" x="8" y="72" width="104" height="70" />
                    <circle className="flask-bubble fb1" cx="50" cy="108" r="4" />
                    <circle className="flask-bubble fb2" cx="63" cy="101" r="3" />
                    <circle className="flask-bubble fb3" cx="56" cy="112" r="2.5" />
                  </g>
                  <rect className="flask-rim" x="43" y="7" width="34" height="9" rx="4" />
                </g>
              </svg>
              <span className="flask-spark fs1">✦</span>
              <span className="flask-spark fs2">✧</span>
              <span className="flask-spark fs3">✦</span>
            </div>
            <p className="ok" style={{ margin: 0 }}>🧪 실험 진행 중… {['시약을 넣고 섞는 중이에요', '온도와 pH를 맞추는 중이에요', '색 변화를 확인하는 중이에요'][loadStep]}</p>
            <div className="sim-progress"><div style={{ width: `${[30, 65, 95][loadStep]}%` }} /></div>
          </div>
        )}
        {reveal && !loading && (
          <div className="card-soft">
            <b>시행 결과</b>
            <div className="row" style={{ margin: '8px 0', alignItems: 'flex-end' }}>
              <Tube c={reveal.iodine} label="아이오딘-아이오딘화 칼륨 용액" /><Tube c={reveal.benedict} label="베네딕트(가열 후)" />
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
            {reveal.predicted !== reveal.observed && (
              <div className="note warnbox">
                <b>예측과 결과가 달랐습니다. 왜 그럴까요?</b>
                {condFeedback(reveal.cond, reveal.remaining).map((t, i) => <div key={i} style={{ marginTop: 4 }}>· {t}</div>)}
              </div>
            )}
            {reveal.predicted === reveal.observed && condFeedback(reveal.cond, reveal.remaining).length > 0 && (
              <div className="note good">
                {condFeedback(reveal.cond, reveal.remaining).map((t, i) => <div key={i} style={{ marginTop: 4 }}>· {t}</div>)}
              </div>
            )}
            <p className="small">※ 모델 단순화: 녹말이 남아 있으면 아이오딘 반응은 청람색, 분해되어 생긴 엿당이 충분하면 베네딕트 반응은 황적색 쪽으로 변합니다. 반응 시간이 길수록, 조건이 최적에 가까울수록 분해가 더 진행됩니다.</p>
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
const Q1_OPTIONS = ['녹말이 거의 남아 있지 않고 분해되었다', '녹말이 아주 많이 남아 있다', '단백질이 분해되었다', '아밀레이스가 변성되었다'];
const Q2_OPTIONS = [
  '0℃에서는 효소가 변성되었고, 90℃에서는 작용이 느려졌다.',
  '0℃에서는 효소가 변성되지 않고 작용이 매우 느려졌고, 90℃에서는 효소가 변성되었다.',
  '두 온도 모두 효소가 변성되었다.',
  '두 온도 모두 효소가 변성되지 않고 작용만 느려졌다.',
];
function StepReflect({ onNext }: { onNext: () => void }) {
  const { records, save } = useStudent();
  const runs = records.filter(r => r.kind === 'sim_run').map(r => r.payload as any);
  const saved = [...records].reverse().find(r => r.kind === 'sim_reflect');
  const predEnz = [...records].reverse().find(r => r.kind === 'predict_enzyme');
  const [best, setBest] = useState<number>(saved?.payload.bestRun ?? -1);
  const [q1, setQ1] = useState<number>(saved?.payload.q1 ?? -1);
  const [q2, setQ2] = useState<number>(saved?.payload.q2 ?? -1);
  const [concl, setConcl] = useState(saved?.payload.concl ?? '');
  const [done, setDone] = useState(!!saved);
  const controlledRuns = runs.filter(r => r.controlled);
  const canOpen = runs.length >= 3 && controlledRuns.length >= runs.length - 1;

  if (!canOpen) return <div className="card"><h3>3단계 · 결과 해석</h3><p className="note">시뮬레이션을 <b>3회 이상</b> 시행하고, 대부분의 시행에서 <b>변인을 1개만</b> 바꿔야 해석 단계가 열립니다. (현재 {runs.length}회 시행)</p></div>;

  return (
    <div className="card">
      <h3>3단계 · 결과 해석</h3>
      <label>내 시행 중 녹말이 <b>가장 많이 분해된</b> 시행은? (아래 실험 결과를 보고 고르세요)</label>
      <div className="tablewrap">
        <table className="left">
          <thead>
            <tr><th>선택</th><th>시행</th><th>조건</th><th>아이오딘</th><th>베네딕트</th><th>남은 녹말</th><th>분해 정도</th></tr>
          </thead>
          <tbody>
            {runs.map(r => (
              <tr key={r.n} style={best === r.n ? { background: 'var(--pastel-mint)' } : undefined}>
                <td>
                  <button className={`sm ${best === r.n ? '' : 'ghost'}`} disabled={done} onClick={() => setBest(r.n)}>
                    {best === r.n ? '✔ 선택됨' : '선택'}
                  </button>
                </td>
                <td><b>시행 {r.n}</b></td>
                <td>
                  {r.cond.temp}℃ · pH {r.cond.ph} · 아밀레이스 {r.cond.enz === 0 ? '없음' : `${r.cond.enz}방울`} · {r.cond.time}분
                  {r.controlled === false && <div className="warn small">변인 통제 안 됨</div>}
                </td>
                <td><Swatch c={r.iodine} />{r.iodine}</td>
                <td><Swatch c={r.benedict} />{r.benedict}</td>
                <td><b>{Math.round(r.remaining * 100)}%</b></td>
                <td>{DEG[r.observed]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <label>아이오딘-아이오딘화 칼륨 용액을 넣었더니 <b>황갈색</b>이 나왔다. 이것이 뜻하는 것은?</label>
      {Q1_OPTIONS.map((t, i) => (
        <button key={i} className={done ? (i === 0 ? 'opt correct' : i === q1 ? 'opt wrong' : 'opt') : (q1 === i ? 'opt sel' : 'opt')} disabled={done} onClick={() => setQ1(i)}>{t}</button>
      ))}
      <label>0℃와 90℃에서는 모두 녹말이 거의 분해되지 않았다. 그 까닭을 바르게 설명한 것은?</label>
      {Q2_OPTIONS.map((t, i) => (
        <button key={i} className={done ? (i === 1 ? 'opt correct' : i === q2 ? 'opt wrong' : 'opt') : (q2 === i ? 'opt sel' : 'opt')} disabled={done} onClick={() => setQ2(i)}>{t}</button>
      ))}
      <label>내 시행 번호(예: 시행 2, 시행 4)를 근거로 들어, 온도·pH·효소 양이 아밀레이스의 작용에 어떤 영향을 주는지 쓰세요. (30자 이상)</label>
      <textarea value={concl} onChange={e => setConcl(e.target.value)} disabled={done} />
      <p className="small" style={{ marginTop: 4 }}>현재 {concl.trim().length}자 · 30자 이상 입력하면 제출할 수 있어요.</p>
      {!done
        ? <button disabled={best < 0 || q1 < 0 || q2 < 0 || !minChars(concl, 30)} onClick={async () => {
          const bestRun = runs.find(r => r.n === best)!;
          await save('sim_reflect', { bestRun: best, bestCorrect: degOf(starchRemaining(bestRun.cond)) === 2 && bestRun.controlled, q1, q1Correct: q1 === 0, q2, q2Correct: q2 === 1, concl, hypoOptTemp: predEnz?.payload?.optTemp ?? null });
          setDone(true);
        }}>제출</button>
        : (
          <>
            <p className="ok">제출 완료</p>
            <div className={q1 === 0 ? 'note good' : 'note warnbox'}>
              <b>아이오딘 반응:</b> 녹말이 남아 있으면 청람색, 거의 분해되어 남지 않으면 아이오딘-아이오딘화 칼륨 용액의 황갈색이 나타납니다. {q1 !== 0 && '아이오딘-아이오딘화 칼륨 용액은 원래 황갈색이므로, 황갈색은 녹말이 거의 없다는 뜻입니다.'}
            </div>
            <div className={q2 === 1 ? 'note good' : 'note warnbox'}>
              <b>온도와 효소:</b> 0℃ 부근의 낮은 온도에서는 효소가 변성되지 않았지만 작용이 매우 느려지고, 70℃ 이상의 높은 온도에서는 효소가 변성되어 작용하지 못합니다. 두 경우 모두 ‘효소가 파괴되었다’고 설명하면 안 됩니다.
            </div>
            {predEnz?.payload?.optTemp != null && (
              <div className={predEnz.payload.optTemp === 37 ? 'note good' : 'note warnbox'}>
                <b>처음 예측한 최적 온도:</b> {predEnz.payload.optTemp}℃ → 실제로 아밀레이스는 사람의 체온과 비슷한 <b>37℃ 부근</b>에서 가장 활발합니다.
              </div>
            )}
            <div className="note good">
              <b>3단계 완료!</b> 이제 4단계(실제 실험 설계)로 넘어가세요.{' '}
              <button className="sm" onClick={onNext}>4단계로 이동</button>
            </div>
          </>
        )}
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
        <DetectionLegend />
        <label>모둠 코드 (선생님이 지정한 모둠 번호/이름)</label>
        <div className="row"><input style={{ maxWidth: 160 }} value={gc} onChange={e => { setGc(e.target.value); setSavedMsg(''); }} disabled={planDone} /><button className="ghost" onClick={loadGroup}>모둠 기록 불러오기</button></div>
        <label>실제 실험에서 내가 같게 유지할(통제할) 조건을 모두 고르세요.</label>
        {CONTROL_ITEMS.map(t => (
          <div key={t}><button className={checks.includes(t) ? '' : 'ghost'} disabled={planDone} onClick={() => setChecks(checks.includes(t) ? checks.filter(x => x !== t) : [...checks, t])}>{checks.includes(t) ? '✔ ' : ''}{t}</button></div>
        ))}
        <label>실제 실험 결과가 시뮬레이션과 똑같이 나오지 않을 수 있는 까닭은? (15자 이상)</label>
        <textarea value={diff} onChange={e => setDiff(e.target.value)} disabled={planDone} placeholder="(힌트: 온도 유지, 농도, 효소 활성, 오차)" />
        <p className="small" style={{ marginTop: 4 }}>현재 {diff.trim().length}자 · 15자 이상 입력하면 제출할 수 있어요.</p>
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
          <div key={t.temp} className="card-soft">
            <b>{t.temp}℃</b>
            <div className="row" style={{ alignItems: 'flex-end' }}>
              <div><label>아이오딘-아이오딘화 칼륨 용액 색</label><select value={t.iodine} onChange={e => upd(i, 'iodine', e.target.value)}><option value="">-- 선택 --</option>{IODINE_COLORS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
              <div><label>베네딕트 반응 색(가열 후)</label><select value={t.benedict} onChange={e => upd(i, 'benedict', e.target.value)}><option value="">-- 선택 --</option>{BENEDICT_COLORS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
              {t.iodine && <div className="row"><Tube c={t.iodine} label="아이오딘-아이오딘화 칼륨 용액" />{t.benedict && <Tube c={t.benedict} label="베네딕트" />}</div>}
            </div>
            <label>관찰한 점 (예: 37℃에서만 황갈색, 70℃ 이상은 청람색 유지)</label>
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
      {step === 1 && <StepSim onNext={() => setStep(2)} />}
      {step === 2 && <StepReflect onNext={() => setStep(3)} />}
      {step === 3 && <StepReal />}
    </>
  );
}
