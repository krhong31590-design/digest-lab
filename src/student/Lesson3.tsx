import { useEffect, useState } from 'react';
import { useStudent, has } from './context';
import { store } from '../lib/store';
import type { RecordRow, Student as Stu } from '../lib/types';
import { Swatch, Tube, minChars } from '../ui';


const CLAIMS = [
  '아밀레이스는 37℃ 부근에서 녹말을 가장 잘 분해한다.',
  '온도가 높을수록 아밀레이스가 녹말을 더 잘 분해한다.',
  '아밀레이스의 작용은 온도와 관계없이 일정하다.',
  '아밀레이스는 70℃ 이상에서도 녹말을 가장 잘 분해한다.',
];
const REASONS = ['실제 실험에서 온도를 일정하게 유지하기 어려웠다', '효소 용액의 활성이나 농도가 시뮬레이션과 달랐다', '반응 시간이 충분하지 않았거나 일정하지 않았다', '눈으로 색을 구분하는 기준이 사람마다 달랐다', '베네딕트 반응의 가열 정도가 충분하지 않았다'];
const TAGS = ['근거가 분명해요', '설명이 이해하기 쉬워요', '실제 실험과 비교를 잘했어요', '조금 더 설명했으면 좋겠어요'];

export default function Lesson3() {
  const { cls, student, records, groups, save, reload } = useStudent();
  const [step, setStep] = useState(0);
  const simRuns = records.filter(r => r.kind === 'sim_run').map(r => r.payload as any);
  const plan = [...records].reverse().find(r => r.kind === 'real_plan');
  const groupCode = plan?.payload.groupCode;
  const group = groups.find(g => g.group_code === groupCode);

  const steps = ['비교', '결론(CER)', '발표·동료 평가'];
  const flags = [has(records, 'compare'), has(records, 'cer'), has(records, 'peer_comment')];
  return (
    <>
      <div className="tabs">{steps.map((s, i) => <button key={s} className={step === i ? 'on' : ''} onClick={() => setStep(i)}>{flags[i] ? '✔ ' : ''}{i + 1}. {s}</button>)}</div>
      {step === 0 && <StepCompare />}
      {step === 1 && <StepCer simRuns={simRuns} group={group} groupCode={groupCode} />}
      {step === 2 && <StepGallery onRefresh={reload} />}
    </>
  );
}

function StepCompare() {
  const { records, groups, save } = useStudent();
  const simRuns = records.filter(r => r.kind === 'sim_run').map(r => r.payload as any);
  const plan = [...records].reverse().find(r => r.kind === 'real_plan');
  const group = groups.find(g => g.group_code === plan?.payload.groupCode);
  const saved = [...records].reverse().find(r => r.kind === 'compare');
  const [judge, setJudge] = useState(saved?.payload.judge ?? '');
  const [reasons, setReasons] = useState<string[]>(saved?.payload.reasons ?? []);
  const [text, setText] = useState(saved?.payload.text ?? '');
  const [done, setDone] = useState(!!saved);

  if (!group || simRuns.length === 0) return <div className="card"><h3>1단계 · 시뮬레이션과 실제 실험 비교</h3><p className="note">비교하려면 <b>2차시에서 시뮬레이션을 시행</b>하고, <b>모둠 실제 실험 결과</b>가 저장되어 있어야 합니다. {!plan && '아직 실제 실험 설계를 제출하지 않았습니다.'} {plan && !group && `모둠 코드 '${plan.payload.groupCode}'의 저장된 기록이 없습니다.`}</p></div>;

  const realTubes = group.tubes as any[];
  const agrees = realTubes.map(rt => {
    const same = simRuns.filter(s => s.cond.temp === rt.temp);
    if (!same.length) return { temp: rt.temp, status: '시뮬레이션에 같은 온도 시행 없음' };
    const ok = same.some(s => s.iodine === rt.iodine);
    return { temp: rt.temp, status: ok ? '아이오딘 색 일치' : `다름(시뮬레이션: ${same.map((s: any) => s.iodine).join(' / ')})`, ok };
  });
  const anyDiff = agrees.some(a => (a as any).ok === false);

  return (
    <div className="card">
      <h3>1단계 · 시뮬레이션과 실제 실험 비교</h3>
      <h4>내 시뮬레이션 시행</h4>
      <table className="left"><thead><tr><th>#</th><th>온도</th><th>pH</th><th>효소</th><th>시간</th><th>아이오딘</th><th>베네딕트</th></tr></thead>
        <tbody>{simRuns.map(r => <tr key={r.n}><td>{r.n}</td><td>{r.cond.temp}℃</td><td>{r.cond.ph}</td><td>{r.cond.enz === 0 ? '없음' : r.cond.enz + '방울'}</td><td>{r.cond.time}분</td><td><Swatch c={r.iodine} />{r.iodine}</td><td><Swatch c={r.benedict} />{r.benedict}</td></tr>)}</tbody></table>
      <h4>모둠 {group.group_code} 실제 실험 결과</h4>
      <table className="left"><thead><tr><th>온도</th><th>아이오딘</th><th>베네딕트</th><th>관찰</th><th>비교</th></tr></thead>
        <tbody>{realTubes.map(t => {
          const a = agrees.find(x => x.temp === t.temp)!;
          return <tr key={t.temp}><td>{t.temp}℃</td><td><Swatch c={t.iodine} />{t.iodine}</td><td><Swatch c={t.benedict} />{t.benedict}</td><td>{t.obs}</td><td className={(a as any).ok === false ? 'warn' : ''}>{a.status}</td></tr>;
        })}</tbody></table>
      <label>전체적으로 시뮬레이션과 실제 실험은 어땠나요?</label>
      <div className="row">{[['일치', '대체로 일치했다'], ['partial', '일부는 같고 일부는 달랐다'], ['diff', '많이 달랐다']].map(([k, v]) => <button key={k} className={judge === k ? '' : 'ghost'} disabled={done} onClick={() => setJudge(k)}>{v}</button>)}</div>
      <label>차이가 났다면 그 까닭으로 생각하는 것을 모두 고르세요.</label>
      {REASONS.map(r => <button key={r} className={reasons.includes(r) ? 'opt sel' : 'opt'} disabled={done} onClick={() => setReasons(reasons.includes(r) ? reasons.filter(x => x !== r) : [...reasons, r])}>{reasons.includes(r) ? '✔ ' : '☐ '}{r}</button>)}
      {judge === 'diff' && reasons.length === 0 && <p className="small">‘많이 달랐다’를 골랐다면 그럴 만한 까닭도 함께 골라 보세요. (예: 온도 유지의 어려움, 효소 활성 차이)</p>}
      <label>비교한 결과와 그 까닭을 쓰세요. (20자 이상)</label>
      <textarea value={text} onChange={e => setText(e.target.value)} disabled={done} placeholder="예: 37℃에서는 둘 다 황갈색이었지만 90℃에서 실제 실험은 옅은 청람색이 나왔다. 실제 실험은 온도를 정확히 유지하기 어려웠고…" />
      {!done
        ? <button disabled={!judge || !minChars(text, 20)} onClick={async () => { await save('compare', { judge, reasons, text, anyDiff, agreements: agrees }); setDone(true); }}>제출</button>
        : <p className="ok">제출 완료</p>}
    </div>
  );
}

function StepCer({ simRuns, group, groupCode }: { simRuns: any[]; group: any; groupCode?: string }) {
  const { records, save, reload } = useStudent();
  const saved = [...records].reverse().find(r => r.kind === 'cer');
  const [claim, setClaim] = useState(saved?.payload.claim ?? '');
  const [ev, setEv] = useState<string[]>(saved?.payload.evidence ?? []);
  const [reason, setReason] = useState(saved?.payload.reasoning ?? '');
  const [done, setDone] = useState(!!saved?.payload.submitted);
  const evidence: { id: string; label: string }[] = [
    ...simRuns.map(r => ({ id: `sim-${r.n}`, label: `[시뮬레이션] 시행 ${r.n}: ${r.cond.temp}℃·pH ${r.cond.ph}·효소 ${r.cond.enz === 0 ? '없음' : r.cond.enz + '방울'}·${r.cond.time}분 → 남은 녹말 ${Math.round(r.remaining * 100)}%, ${r.iodine}, ${r.benedict}` })),
    ...((group?.tubes ?? []) as any[]).map(t => ({ id: `real-${t.temp}`, label: `[실제 실험] ${groupCode} 모둠 ${t.temp}℃: 아이오딘 ${t.iodine}, 베네딕트 ${t.benedict}${t.obs ? ` (${t.obs})` : ''}` })),
  ];
  const toggle = (id: string) => !done && setEv(ev.includes(id) ? ev.filter(x => x !== id) : [...ev, id]);
  const claimCorrect = claim === CLAIMS[0];

  async function submit() {
    if (!saved?.payload.submitted) {
      await save('cer', { claim, evidence: ev, reasoning: reason, submitted: true, groupCode, claimCorrect });
    }
    setDone(true); await reload();
  }

  return (
    <div className="card">
      <h3>2단계 · 결론 쓰기 (주장-근거-추론)</h3>
      <p className="note">근거는 내 시뮬레이션 자료와 모둠 실제 실험 자료에서 <b>2개 이상</b> 선택해야 합니다. 제출한 결론은 선생님이 승인해야 친구들에게 공개됩니다.</p>
      <label>① 주장 (Claim)</label>
      {CLAIMS.map(c => <button key={c} className={claim === c && !done ? 'opt sel' : 'opt'} disabled={done} onClick={() => setClaim(c)}>{claim === c ? '✔ ' : '☐ '}{c}</button>)}
      <label>② 근거 (Evidence) — 자료에서 고르기 (2개 이상)</label>
      {evidence.length === 0 && <p className="warn">선택할 자료가 없습니다. 2차시 시뮬레이션과 모둠 실제 실험 기록을 먼저 저장하세요.</p>}
      {evidence.map(e => <button key={e.id} className={ev.includes(e.id) ? 'opt sel' : 'opt'} disabled={done} onClick={() => toggle(e.id)}>{ev.includes(e.id) ? '✔ ' : '☐ '}{e.label}</button>)}
      <label>③ 추론 (Reasoning) — 왜 이 근거가 내 주장을 뒷받침하는지, 효소의 작용과 연결해 쓰세요. (30자 이상)</label>
      <textarea value={reason} onChange={e => setReason(e.target.value)} disabled={done} placeholder="예: 37℃에서 남은 녹말이 가장 적었고, 70℃ 이상에서는 효소가 변성되어 작용하지 못했기 때문에…" />
      {reason.trim().length >= 30 && !/(효소|아밀레이스|변성)/.test(reason) && !done && (
        <p className="small">힌트: 효소의 작용(예: 적정 온도, 변성)과 연결해 설명하면 추론이 더 탄탄해집니다.</p>
      )}
      {!done && <button disabled={!claim || ev.length < 2 || !minChars(reason, 30)} onClick={submit}>결론 제출</button>}
      {saved && <p className={saved.published ? 'ok' : 'warn'}>{saved.published ? '✔ 선생님이 승인하여 학급 갤러리에 공개되었습니다.' : '선생님 승인 대기 중입니다.'} <button className="ghost" onClick={reload}>승인 상태 새로고침</button></p>}
      {saved && (
        <>
          <div className="note">
            <b>결론 되돌아보기</b>
            <div className={saved.payload.claimCorrect ? 'ok' : 'bad'}>
              {saved.payload.claimCorrect
                ? '주장이 자료와 잘 맞습니다. 37℃ 부근에서 아밀레이스의 작용이 가장 활발합니다.'
                : `주장을 다시 점검해 보세요. 70℃ 이상에서는 효소가 변성되어 작용하지 못하므로 ‘온도가 높을수록 더 잘 분해된다’거나 ‘70℃ 이상에서 가장 잘 분해된다’는 설명은 자료와 맞지 않습니다.`}
            </div>
            {!/(효소|아밀레이스|변성|적정|최적)/.test(saved.payload.reasoning) && (
              <div>추론에 효소의 작용(예: 37℃ 부근에서 활발, 70℃ 이상에서 변성)을 연결하면 더 좋습니다.</div>
            )}
          </div>
          <div className="small">제출한 주장: {saved.payload.claim}<br />근거 {saved.payload.evidence.length}개 · 추론 {saved.payload.reasoning.length}자</div>
        </>
      )}
    </div>
  );
}

function StepGallery({ onRefresh }: { onRefresh: () => Promise<void> }) {
  const { cls, student, records, save } = useStudent();
  const [all, setAll] = useState<RecordRow[]>([]);
  const [published, setPublished] = useState<RecordRow[]>([]);
  const [students, setStudents] = useState<Stu[]>([]);
  const [openId, setOpenId] = useState<string>('');
  const [tag, setTag] = useState('');
  const [comment, setComment] = useState('');
  const [msg, setMsg] = useState('');

  async function load() {
    setAll(await store.records(cls.code));
    setPublished(await store.publishedRecords(cls.code));
    setStudents(await store.students(cls.code));
  }
  useEffect(() => { load(); }, []);
  const nameOf = (sid: string) => { const s = students.find(x => x.id === sid); return s ? `${s.number}번 ${s.name}` : '친구'; };
  const myCer = [...records].reverse().find(r => r.kind === 'cer');
  const myComments = all.filter(r => r.kind === 'peer_comment' && r.payload.targetId === myCer?.id);
  const myCommentTargets = records.filter(r => r.kind === 'peer_comment').map(r => r.payload.targetId);
  const others = published.filter(r => r.student_id !== student.id);

  async function post(target: RecordRow) {
    await save('peer_comment', { targetId: target.id, targetName: nameOf(target.student_id), tag, text: comment, cerClaim: target.payload.claim });
    setMsg('댓글을 남겼습니다.'); setOpenId(''); setTag(''); setComment('');
    await load(); await onRefresh();
  }

  return (
    <>
      <div className="card">
        <h3>3단계 · 학급 갤러리 (선생님 승인 작품)</h3>
        <p className="small">선생님이 공개를 승인한 친구들의 결론만 이름과 함께 볼 수 있습니다. <button className="ghost" onClick={load}>새로고침</button></p>
        {others.length === 0 && <p className="note">아직 공개된 친구들의 결론이 없습니다. 선생님이 승인하면 여기에 나타납니다.</p>}
        {others.map(r => {
          const already = myCommentTargets.includes(r.id);
          const cs = all.filter(x => x.kind === 'peer_comment' && x.payload.targetId === r.id);
          return (
            <div key={r.id} className="card-soft">
              <div className="row" style={{ justifyContent: 'space-between' }}><b>{nameOf(r.student_id)}</b><span className="small">{new Date(r.created_at).toLocaleString()}</span></div>
              <p><b>주장:</b> {r.payload.claim}</p>
              <p><b>추론:</b> {r.payload.reasoning}</p>
              <details><summary>근거 {r.payload.evidence.length}개 보기</summary><ul>{r.payload.evidence.map((id: string) => {
                const sim = simIdOf(id); const real = sim?.startsWith('real-');
                return <li key={id}>{sim?.startsWith('sim-') ? `시뮬레이션 시행 ${sim.slice(4)}` : real ? `실제 실험 ${sim!.slice(5)}℃ 자료` : id}</li>;
              })}</ul></details>
              {cs.length > 0 && <div className="note">{cs.map(c => <div key={c.id}>💬 <b>{nameOf(c.student_id)}</b> [{c.payload.tag}] {c.payload.text}</div>)}</div>}
              {!already && (openId === r.id ? (
                <div>
                  <label>한 줄 평가 태그</label>
                  <div className="row">{TAGS.map(t => <button key={t} className={tag === t ? '' : 'ghost'} onClick={() => setTag(t)}>{t}</button>)}</div>
                  <label>친구의 결론에 대한 피드백 (10자 이상)</label>
                  <textarea value={comment} onChange={e => setComment(e.target.value)} />
                  <button disabled={!tag || !minChars(comment, 10)} onClick={() => post(r)}>댓글 남기기</button>
                </div>
              ) : <button className="ghost" onClick={() => { setOpenId(r.id); setTag(''); setComment(''); setMsg(''); }}>이 결론에 피드백 남기기</button>)}
              {already && <p className="small">이미 피드백을 남겼습니다.</p>}
            </div>
          );
        })}
        {msg && <p className="ok">{msg}</p>}
      </div>
      <div className="card">
        <h3>내 결론에 달린 피드백</h3>
        {!myCer && <p className="small">아직 결론을 제출하지 않았습니다.</p>}
        {myCer && myComments.length === 0 && <p className="small">아직 받은 피드백이 없습니다. 선생님 승인 후 친구들이 볼 수 있습니다.</p>}
        {myComments.map(c => <div key={c.id} className="note">💬 <b>{nameOf(c.student_id)}</b> [{c.payload.tag}] {c.payload.text}</div>)}
      </div>
    </>
  );
}
function simIdOf(id: string) { return id; }
