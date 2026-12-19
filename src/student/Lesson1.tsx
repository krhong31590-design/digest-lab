import { useState } from 'react';
import { useStudent, has, mealDone, lesson1Complete } from './context';
import { NUTRIENTS, ORGANS, NUTRIENT_LABEL, ORGAN_LABEL, DIGESTS, FACTS, END_PRODUCT, tractProfile } from '../science/model';
import type { Nutrient, Organ } from '../science/model';
import { CELL_FEEDBACK, QUIZ, quizScore } from '../science/content';
import { NutrientDoodle, DOODLE_CAPTION } from '../science/doodles';
import { DigestiveDiagram } from './DigestiveDiagram';
import { minChars } from '../ui';

const ORDER_KEY = ['mouth', 'esophagus', 'stomach', 'small', 'large', 'anus'] as const;
const ORDER_LABEL: Record<string, string> = { mouth: '입', esophagus: '식도', stomach: '위', small: '소장', large: '대장', anus: '항문' };
const SHUFFLED = ['small', 'mouth', 'large', 'stomach', 'anus', 'esophagus'];

/* ---------- 1. 소화관 순서 ---------- */
function StepOrder({ onNext }: { onNext: () => void }) {
  const { records, save } = useStudent();
  const saved = [...records].reverse().find(r => r.kind === 'order');
  const [picked, setPicked] = useState<string[]>(saved?.payload.picked ?? []);
  const [reason, setReason] = useState<string>(saved?.payload.reason ?? '');
  const [checked, setChecked] = useState(!!saved);
  const [done, setDone] = useState(!!saved);
  const all = picked.length === 6;
  const correct = all && picked.every((k, i) => k === ORDER_KEY[i]);
  const locked = done || (checked && correct);

  function toggle(k: string) {
    if (locked) return;
    setChecked(false);
    if (picked.includes(k)) setPicked(picked.filter(x => x !== k));
    else if (picked.length < 6) setPicked([...picked, k]);
  }
  function remove(k: string) { if (!locked) { setChecked(false); setPicked(picked.filter(x => x !== k)); } }
  function clearAll() { if (!locked) { setChecked(false); setPicked([]); } }

  async function submit() {
    if (!correct) return;
    if (!minChars(reason, 15)) return;
    await save('order', { picked, reason, correct, tries: (saved?.payload?.tries ?? 0) + 1 });
    setDone(true);
  }
  function retry() { setPicked([]); setChecked(false); }

  return (
    <div className="card">
      <h3>1단계 · 음식물이 지나가는 순서</h3>
      <p>기관을 <b>음식물이 지나가는 순서대로</b> 클릭하세요. 잘못 눌렀다면 <b>다시 눌러 취소</b>하거나 아래에서 고친 뒤 다시 고르면 됩니다.</p>
      <div className="order-layout">
        <figure className="order-figure">
          <DigestiveDiagram />
          <figcaption>
            <b>사람의 소화계</b>
            소화관: 입 → 식도 → 위 → 소장 → 대장 → 항문<br />
            소화 보조 기관: 침샘 · 간 · 쓸개 · 이자<br />
            <span className="small">※ 실제 기관의 모양과 위치를 교육용으로 단순화한 그림입니다.</span>
          </figcaption>
        </figure>
        <div className="order-main">
          <div className="row">
            {SHUFFLED.map(k => {
              const order = picked.indexOf(k);
              return (
                <button key={k} className={order >= 0 ? '' : 'ghost'} disabled={locked || (picked.length === 6 && order < 0)} onClick={() => toggle(k)}>
                  {order >= 0 ? `${order + 1}. ${ORDER_LABEL[k]} ✓` : ORDER_LABEL[k]}
                </button>
              );
            })}
          </div>
          <p>내가 고른 순서: {picked.length ? picked.map(k => ORDER_LABEL[k]).join(' → ') : '(없음)'}</p>
          {picked.length > 0 && !locked && (
            <div className="row" style={{ marginBottom: 8 }}>
              <span className="small">고친 순서:</span>
              {picked.map((k, i) => (
                <button key={k} className="ghost sm" onClick={() => remove(k)} title="눌러서 빼기">{i + 1}. {ORDER_LABEL[k]} ×</button>
              ))}
              <button className="ghost sm" onClick={clearAll}>전체 지우기</button>
            </div>
          )}
          {all && !checked && <button onClick={() => setChecked(true)}>확인</button>}
          {checked && (
            <div className={correct ? 'ok' : 'bad'}>
              {correct ? '✔ 순서가 맞습니다! 소장 → 대장 순서까지 정확합니다.' : '✘ 순서가 맞지 않습니다. 옆의 소화계 그림을 참고해 위 기관을 눌러 빼거나 고친 순서에서 ×를 눌러 다시 배열해 보세요.'}
              {!correct && <div><button className="ghost" onClick={retry}>전체 지우고 다시 하기</button></div>}
            </div>
          )}
          {correct && !done && (
            <>
              <div className="note">침샘·간·쓸개·이자는 소화관을 지나지 않지만 소화액을 만들거나 보내는 <b>소화 보조 기관</b>입니다. (쓸개는 간에서 만든 쓸개즙을 저장했다가 내보냅니다.)</div>
              <label>소장이 소화관에서 가장 긴 까닭은 무엇일까요? (15자 이상)</label>
              <textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="(힌트: 길다, 충분히, 시간, 흡수)" />
              <button disabled={!minChars(reason, 15)} onClick={submit}>제출</button>
            </>
          )}
          {done && (
            <div className="note good">
              <b>1단계 제출 완료!</b> 이제 2단계(소화 예측·시뮬레이션)로 넘어가세요.{' '}
              <button className="sm" onClick={onNext}>2단계로 이동</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- 2. 영양소별 소화 예측 → 시뮬레이션 ---------- */
function StageBar({ n, organ }: { n: Nutrient; organ: Organ }) {
  const row = tractProfile(n).find(r => r.organ === organ)!;
  const bar = (label: string, v: number, color: string) => (
    <div className="row" style={{ margin: '4px 0' }}>
      <span style={{ width: 230 }}>{label}</span>
      <div style={{ flex: 1, background: '#f1efec', height: 18, borderRadius: 9 }}>
        <div style={{ width: `${v * 100}%`, background: color, height: 18, borderRadius: 9 }} />
      </div>
      <span style={{ width: 48, textAlign: 'right' }}>{Math.round(v * 100)}%</span>
    </div>
  );
  const labels: Record<Nutrient, [string, string, string]> = {
    starch: ['녹말(큰 분자)', '엿당(중간)', '포도당(최종)'],
    protein: ['단백질(큰 분자)', '펩타이드(중간)', '아미노산(최종)'],
    fat: ['지방(글리세롤+지방산 3개)', '작은 지방 알갱이(쓸개즙)', '지방산+모노글리세리드(최종)'],
  };
  return (
    <div>
      {bar(labels[n][0], row.big, '#c9a227')}
      {bar(labels[n][1], row.mid, '#e67e22')}
      {bar(labels[n][2], row.end, '#27ae60')}
    </div>
  );
}

function StepTract({ onNext }: { onNext: () => void }) {
  const { records, save } = useStudent();
  const savedPred = [...records].reverse().find(r => r.kind === 'predict_tract');
  const savedExp = [...records].reverse().find(r => r.kind === 'explain_tract');
  const [grid, setGrid] = useState<Record<string, boolean>>(savedPred?.payload.grid ?? {});
  const [why, setWhy] = useState<string>(savedPred?.payload.why ?? '');
  const [predDone, setPredDone] = useState(!!savedPred);
  const [editingPred, setEditingPred] = useState(false);
  const [simStep, setSimStep] = useState<Record<Nutrient, Organ | 'none'>>({ starch: 'none', protein: 'none', fat: 'none' });
  const [simmed, setSimmed] = useState(!!savedExp);
  const [explain, setExplain] = useState(savedExp?.payload.explain ?? '');
  const [expDone, setExpDone] = useState(!!savedExp);

  const key = (n: Nutrient, o: Organ) => `${n}:${o}`;
  // 정답과 달라도 괜찮다: 영양소(행)마다 한 곳 이상만 선택하면 제출할 수 있다.
  const allFilled = NUTRIENTS.every(n => ORGANS.some(o => !!grid[key(n, o)]));

  async function submitPred() {
    await save('predict_tract', { grid, why });
    setPredDone(true);
    setEditingPred(false);
  }
  function runOrgan(o: Organ) {
    setSimStep({ starch: o, protein: o, fat: o });
  }
  const mismatches = NUTRIENTS.flatMap(n => ORGANS.filter(o => (grid[key(n, o)] ?? false) !== DIGESTS[n][o]).map(o => ({ n, o })));
  const correctCount = 9 - mismatches.length;

  return (
    <>
      <div className="card">
        <h3>2단계 · 어디에서 어떤 영양소가 소화될까? (예측)</h3>
        <p>소화 효소가 작용한다고 생각하는 칸을 선택하세요. 정답과 달라도 괜찮습니다. <b>녹말·단백질·지방 각 줄마다 한 곳 이상</b> 고르면 예측을 저장하고 시뮬레이션 결과와 비교할 수 있어요.</p>
        <div className="doodle-key">
          {NUTRIENTS.map(n => (
            <div key={n} className="doodle-key-item">
              <NutrientDoodle nutrient={n} small />
              <div><b>{NUTRIENT_LABEL[n]}</b><div className="doodle-cap">{DOODLE_CAPTION[n]}</div></div>
            </div>
          ))}
        </div>
        <div className="tablewrap">
          <table>
            <thead><tr><th>영양소</th>{ORGANS.map(o => <th key={o}>{ORGAN_LABEL[o]}</th>)}</tr></thead>
            <tbody>
              {NUTRIENTS.map(n => (
                <tr key={n}><th className="nuthead"><NutrientDoodle nutrient={n} small /><div><b>{NUTRIENT_LABEL[n]}</b><div className="doodle-cap">{DOODLE_CAPTION[n]}</div></div></th>
                  {ORGANS.map(o => {
                    const on = !!grid[key(n, o)];
                    return <td key={o} className={`cell ${on ? 'on' : ''}`} onClick={() => (!predDone || editingPred) && setGrid({ ...grid, [key(n, o)]: !on })}>{on ? '소화됨' : '—'}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {(!predDone || editingPred) ? (
          <>
            {editingPred && <div className="note">예측을 수정하고 있어요. 칸을 다시 눌러 고친 뒤 아래 버튼으로 저장하세요.</div>}
            <label>가장 확신하는 예측 하나와 그 이유 (선택 · 쓰면 더 좋아요)</label>
            <textarea value={why} onChange={e => setWhy(e.target.value)} placeholder="예: 단백질은 위에서 펩신이 작용한다고 생각한다. 왜냐하면…" />
            <div className="row">
              <button disabled={!allFilled} onClick={submitPred}>{editingPred ? '수정한 예측 저장' : '예측 제출하고 시뮬레이션 열기'}</button>
              {editingPred && (
                <button className="ghost" onClick={() => { setGrid(savedPred?.payload.grid ?? {}); setWhy(savedPred?.payload.why ?? ''); setEditingPred(false); }}>
                  수정 취소
                </button>
              )}
            </div>
            {!allFilled && <p className="small">아직 선택하지 않은 영양소 줄이 있어요. <b>각 줄마다 한 곳 이상</b> 선택하면 버튼이 활성화됩니다. 소화되지 않는다고 생각하는 칸은 그대로 두세요.</p>}
          </>
        ) : (
          <div className="note good">
            예측이 저장되었습니다. 시뮬레이션 결과와 비교해 보세요.{' '}
            {!expDone && <button className="ghost sm" onClick={() => setEditingPred(true)}>예측 수정하기</button>}
          </div>
        )}
      </div>

      {predDone && !editingPred && (
        <div className="card">
          <h3>3단계 · 소화관 시뮬레이션</h3>
          <p>기관을 하나씩 통과시키며 영양소가 어떻게 변하는지 관찰하세요.</p>
          <div className="row">
            {ORGANS.map(o => <button key={o} className="ghost" onClick={() => runOrgan(o)}>{ORGAN_LABEL[o]} 통과</button>)}
            {NUTRIENTS.every(n => simStep[n] === 'small') && <button className="ghost" onClick={() => setSimmed(true)}>관찰 마치기</button>}
          </div>
          {NUTRIENTS.map(n => (
            <div key={n} className="card-soft">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <span className="row" style={{ gap: 8 }}><NutrientDoodle nutrient={n} small /><span><b>{NUTRIENT_LABEL[n]}</b><span className="doodle-cap"> · {DOODLE_CAPTION[n]}</span></span></span>
                <span className="chip">{simStep[n] === 'none' ? '아직 통과 전' : `${ORGAN_LABEL[simStep[n] as Organ]} 통과 후`}</span>
              </div>
              {simStep[n] !== 'none' && (
                <>
                  <StageBar n={n} organ={simStep[n] as Organ} />
                  {FACTS[n][simStep[n] as Organ]
                    ? <div className="note"><b>{FACTS[n][simStep[n] as Organ]!.agent}</b> → {FACTS[n][simStep[n] as Organ]!.change}</div>
                    : <div className="note">이 기관에서는 {NUTRIENT_LABEL[n]}의 화학적 소화가 일어나지 않습니다.</div>}
                </>
              )}
            </div>
          ))}
          {NUTRIENTS.every(n => simStep[n] === 'small') && <p className="small">소장에서 모든 영양소가 최종 산물로 분해되었습니다. 최종 산물은 소장의 융털에서 흡수됩니다.</p>}
        </div>
      )}

      {predDone && !editingPred && simmed && (
        <div className="card">
          <h3>4단계 · 예측과 비교하기</h3>
          <p className="ok">예측이 맞은 칸: <b>{correctCount}/9</b></p>
          <div className="tablewrap">
          <table>
            <thead><tr><th>영양소</th>{ORGANS.map(o => <th key={o}>{ORGAN_LABEL[o]}</th>)}</tr></thead>
            <tbody>
              {NUTRIENTS.map(n => (
                <tr key={n}><th className="nuthead"><NutrientDoodle nutrient={n} small /><div><b>{NUTRIENT_LABEL[n]}</b></div></th>
                  {ORGANS.map(o => {
                    const my = !!grid[key(n, o)], real = DIGESTS[n][o];
                    return <td key={o} className={my === real ? 'ok' : 'bad'}>{my === real ? '일치' : `예측 ${my ? 'O' : 'X'} / 실제 ${real ? 'O' : 'X'}`}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          {mismatches.length > 0 && (
            <div className="note warnbox">
              <b>내 예측과 달랐던 칸을 짚어 봅시다</b>
              {mismatches.map(m => {
                const my = !!grid[key(m.n, m.o)], real = DIGESTS[m.n][m.o];
                return (
                  <div key={key(m.n, m.o)} style={{ marginTop: 6 }}>
                    <b>{NUTRIENT_LABEL[m.n]} · {ORGAN_LABEL[m.o]}</b> — 나는 ‘{my ? '소화된다' : '소화되지 않는다'}’라고 예측, 실제는 ‘{real ? '소화된다' : '소화되지 않는다'}’.
                    {' '}{CELL_FEEDBACK[m.n][m.o]}
                  </div>
                );
              })}
            </div>
          )}
          {mismatches.length === 0 && <div className="note good">9칸을 모두 정확하게 예측했습니다! 이제 왜 그런지 효소의 관점에서 설명해 보세요.</div>}
          {!expDone ? (
            <>
              <label>{mismatches.length ? '예측과 달랐던 칸 하나를 골라, 왜 그렇게 생각했는지와 실제로 어떤 소화액(효소)이 작용하는지 쓰세요. (20자 이상)' : '모두 맞혔습니다! 지방이 입과 위에서 소화되지 않는 까닭을 효소의 관점에서 쓰세요. (20자 이상)'}</label>
              <textarea value={explain} onChange={e => setExplain(e.target.value)} />
              <button disabled={!minChars(explain, 20)} onClick={async () => { await save('explain_tract', { explain, correctCount, mismatches }); setExpDone(true); }}>제출</button>
            </>
          ) : (
            <>
              <p className="ok">제출 완료 · 최종 산물: 녹말→{END_PRODUCT.starch}, 단백질→{END_PRODUCT.protein}, 지방→{END_PRODUCT.fat}</p>
              <div className="note good">
                <b>2단계 완료!</b> 이제 3단계(급식 적용)로 넘어가세요.{' '}
                <button className="sm" onClick={onNext}>3단계로 이동</button>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}

/* ---------- 3. 우리 학교 급식에 적용 ---------- */
function StepMeal({ onNext }: { onNext: () => void }) {
  const { cls, records, save } = useStudent();
  const saved = [...records].reverse().find(r => r.kind === 'meal');
  const [predNut, setPredNut] = useState<Record<string, boolean>>(saved?.payload.predNut ?? {});
  const [predDone, setPredDone] = useState(!!saved);
  const [check, setCheck] = useState<{ name: string; extras: Nutrient[]; missing: Nutrient[] }[] | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [pickedName, setPickedName] = useState<string>(saved?.payload.item ?? '');
  const [startOrgan, setStartOrgan] = useState<Record<string, Organ | ''>>(saved?.payload.startOrgan ?? {});
  const [mealWhy, setMealWhy] = useState<string>(saved?.payload.nut?.why ?? '');
  const [finalDone, setFinalDone] = useState(!!saved?.payload?.item && !!saved?.payload?.nut?.why);
  const [msg, setMsg] = useState('');
  const items = cls.menu;
  const item = items.find(m => m.name === pickedName);

  const nutKey = (itemName: string, n: Nutrient) => `${itemName}:${n}`;
  const toggle = (k: string) => !predDone && setPredNut({ ...predNut, [k]: !predNut[k] });

  async function submitPred() {
    // 정답 확인: 메뉴(행)마다 실제 영양소와 내 선택이 모두 같아야 통과한다.
    const wrong = items.map(m => {
      const selected = NUTRIENTS.filter(n => !!predNut[nutKey(m.name, n)]);
      return {
        name: m.name,
        extras: selected.filter(n => !m.nutrients.includes(n)),
        missing: m.nutrients.filter(n => !selected.includes(n)),
      };
    }).filter(r => r.extras.length > 0 || r.missing.length > 0);
    if (wrong.length > 0) {
      setCheck(wrong);
      setAttempts(a => a + 1);
      return;
    }
    const cells = items.flatMap(m => NUTRIENTS.map(n => (!!predNut[nutKey(m.name, n)] === m.nutrients.includes(n)) ? 1 : 0));
    await save('meal', { predNut, item: '', startOrgan: {}, nut: {}, score: cells.filter(Boolean).length, total: cells.length, passed: true });
    setPredDone(true); setCheck(null); setMsg('영양소 예측이 저장되었습니다. 아래에서 메뉴 하나를 골라 소화 과정을 예측하세요.');
  }
  async function submitFinal() {
    const prev = saved?.payload ?? {};
    await save('meal', { ...prev, predNut, item: pickedName, startOrgan, nut: { why: mealWhy } });
    setFinalDone(true);
  }
  // 정답과 관계없이 메뉴(행)마다 한 가지 이상 영양소를 고르면 제출할 수 있다.
  const allFilled = items.length > 0 && items.every(m => NUTRIENTS.some(n => !!predNut[nutKey(m.name, n)]));

  return (
    <>
      {!predDone && (
        <div className="card">
          <h3>5단계 · 우리 학교 급식 속 영양소 찾기</h3>
          <p>오늘(또는 최근) 급식 메뉴입니다. 메뉴마다 <b>주된 영양소</b>라고 생각하는 것을 모두 표시하세요. 정답이 아니면 바로 다음 단계로 넘어가지 않고, 힌트를 본 뒤 다시 확인할 수 있어요.</p>
          {items.length === 0 && <p className="warn">선생님이 아직 급식 메뉴를 입력하지 않았습니다.</p>}
          <table>
            <thead><tr><th>메뉴</th>{NUTRIENTS.map(n => <th key={n}>{NUTRIENT_LABEL[n]}</th>)}</tr></thead>
            <tbody>
              {items.map(m => (
                <tr key={m.name}><th>{m.name}</th>
                  {NUTRIENTS.map(n => {
                    const k = nutKey(m.name, n); const on = !!predNut[k];
                    return <td key={n} className={`cell ${on ? 'on' : ''}`} onClick={() => toggle(k)}>{on ? 'O' : '—'}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <button disabled={!allFilled} onClick={submitPred}>{check ? '다시 정답 확인' : '영양소 예측 제출'}</button>
          {!allFilled && <span className="small"> 메뉴마다 한 가지 이상 영양소를 선택하면 버튼이 활성화됩니다. 정답과 관계없이 누를 수 있어요.</span>}
          {check && (
            <div className="note warnbox">
              <b>✘ 오답입니다.</b> 바로 6단계로 넘어가지 않고 다시 확인합니다. (시도 {attempts}번)
              <div style={{ marginTop: 6 }}>
                {check.map(r => (
                  <div key={r.name}>
                    <b>{r.name}</b>: {[
                      r.missing.length ? `빠뜨린 영양소 ${r.missing.length}개` : '',
                      r.extras.length ? `주된 영양소가 아닌데 표시한 것 ${r.extras.length}개` : '',
                    ].filter(Boolean).join(', ')}
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 8 }}>
                <b>힌트</b>
                <div>· 녹말은 밥·빵·면·감자·고구마·옥수수 같은 탄수화물 위주 음식에 많아요.</div>
                <div>· 단백질은 고기·생선·달걀·두부·콩·우유 같은 음식에 많아요.</div>
                <div>· 지방은 기름·버터·치즈·튀김·견과류 같은 음식에 많아요.</div>
                <div>· 한 음식에 영양소가 여러 개 들어 있을 수 있고, 주된 영양소가 아닌 것은 표시하지 않아야 해요.</div>
              </div>
              <div style={{ marginTop: 6 }}>표를 고친 뒤 <b>다시 정답 확인</b>을 눌러 주세요.</div>
            </div>
          )}
        </div>
      )}
      {predDone && (
        <div className="card">
          <h3>급식 영양소 예측 결과</h3>
          <table>
            <thead><tr><th>메뉴</th>{NUTRIENTS.map(n => <th key={n}>{NUTRIENT_LABEL[n]}</th>)}<th>실제</th></tr></thead>
            <tbody>
              {items.map(m => (
                <tr key={m.name}><th>{m.name}</th>
                  {NUTRIENTS.map(n => {
                    const mine = !!predNut[nutKey(m.name, n)], real = m.nutrients.includes(n);
                    return <td key={n} className={mine === real ? 'ok' : 'bad'}>{mine === real ? '일치' : `내 예측 ${mine ? 'O' : 'X'}`}</td>;
                  })}
                  <td>{m.nutrients.map(n => NUTRIENT_LABEL[n]).join(', ') || '해당 없음'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="small">영양소는 한 가지 음식에 여러 개 들어 있을 수 있습니다(예: 고기 → 단백질+지방).</p>
        </div>
      )}
      {predDone && !finalDone && (
        <div className="card">
          <h3>6단계 · 급식 메뉴 하나를 골라 소화 과정 예측</h3>
          <label>메뉴 선택</label>
          <select value={pickedName} onChange={e => setPickedName(e.target.value)}>
            <option value="">-- 선택 --</option>
            {items.map(m => <option key={m.name} value={m.name}>{m.name}</option>)}
          </select>
          {item && (
            <>
              <p>이 메뉴의 주된 영양소: {item.nutrients.length ? item.nutrients.map(n => <span className="chip" key={n}>{NUTRIENT_LABEL[n]}</span>) : '없음'}</p>
              {item.nutrients.map(n => {
                const right = startOrgan[n] ? ORGAN_LABEL[ORGANS.find(o => DIGESTS[n][o])!] : '';
                const ok = startOrgan[n] === ORGANS.find(o => DIGESTS[n][o]);
                return (
                  <div key={n} className="row" style={{ margin: '6px 0' }}>
                    <span style={{ width: 150 }}>{NUTRIENT_LABEL[n]}</span>
                    <span>소화가 <b>처음</b> 시작되는 기관:</span>
                    {ORGANS.map(o => (
                      <button key={o} className={startOrgan[n] === o ? '' : 'ghost'} onClick={() => setStartOrgan({ ...startOrgan, [n]: o })}>{ORGAN_LABEL[o]}</button>
                    ))}
                    {startOrgan[n] && (ok ? <span className="ok">✔ 소화 효소가 작용해요</span> : <span className="bad">✘ 이 기관에는 {NUTRIENT_LABEL[n]}을(를) 분해하는 소화 효소가 없어요</span>)}
                    {startOrgan[n] && !ok && <span className="small">정답 기관: {right}</span>}
                  </div>
                );
              })}
              <label>이 급식 메뉴가 소화·흡수되어 우리 몸에서 쓰이는 과정을 서술하세요. (15자 이상)</label>
              <textarea value={mealWhy} onChange={e => setMealWhy(e.target.value)} />
              <button disabled={!minChars(mealWhy, 15)} onClick={submitFinal}>최종 제출</button>
              {!minChars(mealWhy, 15) && (
                <p className="small">15자 이상 쓰면 최종 제출 버튼이 활성화됩니다. (현재 {mealWhy.trim().length}자)</p>
              )}
            </>
          )}
        </div>
      )}
      {finalDone && (
        <div className="card">
          <p className="ok">✔ 1차시 급식 적용 활동을 모두 마쳤습니다. {msg}</p>
          <div className="note good">
            <b>3단계 완료!</b> 이제 4단계(개념 확인)로 넘어가세요.{' '}
            <button className="sm" onClick={onNext}>4단계로 이동</button>
          </div>
        </div>
      )}
    </>
  );
}

/* ---------- 4. 개념 확인 (오개념 점검) ---------- */
function StepQuiz({ onGoLesson2 }: { onGoLesson2?: () => void }) {
  const { records, save } = useStudent();
  const saved = [...records].reverse().find(r => r.kind === 'concept_check');
  const [answers, setAnswers] = useState<Record<string, number>>(saved?.payload.answers ?? {});
  const [submitted, setSubmitted] = useState(!!saved);
  const allDone = QUIZ.every(q => q.id in answers);
  const score = quizScore(answers);
  const wrong = QUIZ.filter(q => q.id in answers && answers[q.id] !== q.answer);
  const l1Done = lesson1Complete(records);

  async function submit() {
    await save('concept_check', { answers, score, total: QUIZ.length, wrongTags: wrong.map(q => q.tag) });
    setSubmitted(true);
  }
  async function retry() { setAnswers({}); setSubmitted(false); }

  return (
    <div className="card">
      <h3>개념 확인 · 헷갈리기 쉬운 것 점검</h3>
      <p>1차시에서 배운 내용을 바탕으로 6문항에 답하세요. 제출하면 문항별 설명을 확인할 수 있습니다.</p>
      {QUIZ.map((q, qi) => {
        const chosen = answers[q.id];
        return (
          <div key={q.id} className="card-soft">
            <b>{qi + 1}. {q.question}</b>
            {q.options.map((opt, oi) => {
              const cls = submitted
                ? (oi === q.answer ? 'opt correct' : oi === chosen ? 'opt wrong' : 'opt')
                : (chosen === oi ? 'opt sel' : 'opt');
              return (
                <button key={oi} className={cls} disabled={submitted} onClick={() => setAnswers({ ...answers, [q.id]: oi })}>
                  {['①', '②', '③', '④'][oi]} {opt}
                </button>
              );
            })}
            {submitted && (
              <div className={chosen === q.answer ? 'note good' : 'note warnbox'}>
                <b>{chosen === q.answer ? '✔ 정답' : `✘ 오답 · 정답은 ${['①', '②', '③', '④'][q.answer]}`}</b> — {q.explanation}
                <span className="chip" style={{ marginLeft: 6 }}>{q.tag}</span>
              </div>
            )}
          </div>
        );
      })}
      {!submitted ? (
        <>
          <button disabled={!allDone} onClick={submit}>개념 확인 제출</button>
          {!allDone && <span className="small"> 모든 문항에 답하세요.</span>}
        </>
      ) : (
        <>
          <p className="ok">점수: {score}/{QUIZ.length}</p>
          {wrong.length > 0 ? (
            <div className="note warnbox">
              <b>다시 볼 개념:</b> {wrong.map(q => q.tag).join(', ')} — 위의 해설을 읽고 ‘다시 풀기’로 한 번 더 확인해 보세요.
            </div>
          ) : (
            <div className="note good">모든 문항을 맞혔습니다. 2차시 효소 실험에서도 오늘 배운 개념을 활용해 보세요.</div>
          )}
          <button className="ghost" onClick={retry}>다시 풀기</button>
          {l1Done ? (
            <div className="note good">
              <b>1차시 활동을 모두 마쳤습니다!</b> 이제 2차시(효소 실험)로 넘어가세요.{' '}
              {onGoLesson2 && <button className="sm" onClick={onGoLesson2}>2차시로 이동</button>}
            </div>
          ) : (
            <div className="note">1차시의 다른 활동(1~3단계)까지 모두 마치면 2차시가 열립니다.</div>
          )}
        </>
      )}
    </div>
  );
}

export default function Lesson1({ onGoLesson2 }: { onGoLesson2?: () => void }) {
  const { records } = useStudent();
  const [step, setStep] = useState(0);
  const steps = ['소화관 순서', '소화 예측·시뮬레이션', '급식 적용', '개념 확인'];
  const flags = [has(records, 'order'), has(records, 'explain_tract'), mealDone(records), has(records, 'concept_check')];
  return (
    <>
      <div className="tabs">
        {steps.map((s, i) => <button key={s} className={step === i ? 'on' : ''} onClick={() => setStep(i)}>{flags[i] ? '✔ ' : ''}{i + 1}. {s}</button>)}
      </div>
      {step === 0 && <StepOrder onNext={() => setStep(1)} />}
      {step === 1 && <StepTract onNext={() => setStep(2)} />}
      {step === 2 && <StepMeal onNext={() => setStep(3)} />}
      {step === 3 && <StepQuiz onGoLesson2={onGoLesson2} />}
    </>
  );
}
