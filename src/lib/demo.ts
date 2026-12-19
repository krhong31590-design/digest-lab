// 수업 전 미리보기·연습용 데모 학급 데이터
import type { Store, RecordRow, Kind } from './types';
import { DEFAULT_MENU, DEFAULT_RUBRIC } from './types';
import {
  starchRemaining, iodineColor, benedictColor, changedVars, NUTRIENTS, ORGANS, DIGESTS,
} from '../science/model';
import type { Cond, Nutrient, Organ } from '../science/model';
import { QUIZ, quizScore, QUIZ_TAGS } from '../science/content';

const CER_CLAIMS = [
  '아밀레이스는 37℃ 부근에서 녹말을 가장 잘 분해한다.',
  '온도가 높을수록 아밀레이스가 녹말을 더 잘 분해한다.',
  '아밀레이스의 작용은 온도와 관계없이 일정하다.',
  '아밀레이스는 70℃ 이상에서도 녹말을 가장 잘 분해한다.',
];

const grid = (yes: string[]): Record<string, boolean> => {
  const g: Record<string, boolean> = {};
  for (const n of NUTRIENTS) for (const o of ORGANS) g[`${n}:${o}`] = yes.includes(`${n}:${o}`);
  return g;
};

// 실제 실험에서 선택할 수 있는 검출 색 이름 (model.ts의 색 단계와 동일)
const IO = { dark: '청람색', mid: '청람색(중간)', pale: '옅은 청람색', yellow: '황갈색(아이오딘-아이오딘화 칼륨 용액 색)' };
const BE = { none: '푸른색(변화 없음)', red: '황적색' };

const GROUPS: { code: string; tubes: any[]; note: string }[] = [
  { code: '1모둠', note: '37℃에서만 아이오딘이 황갈색으로 변했다. 0℃와 70℃는 진한 청람색이 유지되었다.', tubes: [
    { temp: 0, iodine: IO.dark, benedict: BE.none, obs: '아이오딘은 진한 청람색 그대로, 베네딕트는 푸른색 그대로' },
    { temp: 37, iodine: IO.yellow, benedict: BE.red, obs: '37℃만 아이오딘이 황갈색, 베네딕트가 황적색으로 변함' },
    { temp: 70, iodine: IO.dark, benedict: BE.none, obs: '아이오딘 진한 청람색 유지(녹말 남아 있음)' },
  ] },
  { code: '2모둠', note: '20℃는 청람색이 약간 옅어졌고, 37℃에서만 뚜렷하게 황갈색이 나왔다.', tubes: [
    { temp: 20, iodine: IO.mid, benedict: BE.none, obs: '아이오딘은 청람색(중간), 베네딕트는 푸른색 그대로' },
    { temp: 37, iodine: IO.yellow, benedict: BE.red, obs: '아이오딘 황갈색, 베네딕트 황적색' },
    { temp: 90, iodine: IO.dark, benedict: BE.none, obs: '진한 청람색 유지, 베네딕트 푸른색' },
  ] },
  { code: '3모둠', note: '37℃와 50℃ 모두 황갈색이 나왔다.', tubes: [
    { temp: 0, iodine: IO.dark, benedict: BE.none, obs: '진한 청람색 유지' },
    { temp: 37, iodine: IO.yellow, benedict: BE.red, obs: '아이오딘 황갈색, 베네딕트 황적색' },
    { temp: 50, iodine: IO.yellow, benedict: BE.red, obs: '50℃도 황갈색, 37℃보다 옅음' },
  ] },
];

function makeCond(temp: number, ph = 7, enz = 1, time = 5): Cond {
  return { temp, ph, enz, time };
}

function runPayload(cond: Cond, predicted: number, n: number, prev?: Cond) {
  const remaining = starchRemaining(cond);
  const observed = remaining >= 0.7 ? 0 : remaining >= 0.3 ? 1 : 2;
  const changed = prev ? changedVars(prev, cond) : [];
  return {
    cond, predicted, observed, remaining,
    iodine: iodineColor(remaining), benedict: benedictColor(remaining),
    changed, controlled: changed.length <= 1, n,
  };
}

const quizAnswers = (wrongIdx: number[]): Record<string, number> => {
  const a: Record<string, number> = {};
  QUIZ.forEach((q, i) => { a[q.id] = wrongIdx.includes(i) ? (q.answer + 1) % q.options.length : q.answer; });
  return a;
};

/** 데모 학급(학생 6명, 여러 단계의 기록·모둠 결과·평가·공개 CER)을 만든다. */
export async function seedDemo(store: Store): Promise<string> {
  const cls = await store.createClass('2학년 3반 (데모)');
  const code = cls.code;
  const menu = DEFAULT_MENU;
  const students = [] as { id: string; number: number; name: string }[];
  const names = ['김하늘', '이준서', '박서연', '최민준', '정다은', '한지우'];
  for (let i = 0; i < names.length; i++) {
    const s = await store.joinClass(code, i + 1, names[i]);
    if (!s) throw new Error('데모 학생 생성 실패');
    students.push({ id: s.id, number: s.number, name: s.name });
  }
  const add = async (si: number, kind: Kind, payload: any): Promise<RecordRow> =>
    store.addRecord({ class_code: code, student_id: students[si].id, kind, payload });
  const ORDER = ['mouth', 'esophagus', 'stomach', 'small', 'large', 'anus'];

  const orderPayload = (reason: string) => ({ picked: ORDER, reason, correct: true, tries: 1 });
  const predPayload = (yes: string[], why: string) => ({ grid: grid(yes), why });
  const explainPayload = (explain: string, g: Record<string, boolean>) => {
    const mismatches = NUTRIENTS.flatMap(n => ORGANS.filter(o => (g[`${n}:${o}`] ?? false) !== DIGESTS[n][o]).map(o => ({ n, o })));
    return { explain, correctCount: 9 - mismatches.length, mismatches };
  };
  const mealPayload = (item: string, wrongCells: string[], why: string) => {
    const predNut: Record<string, boolean> = {};
    let score = 0, total = 0;
    for (const m of menu) for (const n of NUTRIENTS) {
      const real = m.nutrients.includes(n);
      let mine = real;
      if (wrongCells.includes(`${m.name}:${n}`)) mine = !real;
      predNut[`${m.name}:${n}`] = mine;
      if (mine === real) score++;
      total++;
    }
    const picked = menu.find(m => m.name === item) ?? menu[0];
    const startOrgan: Record<string, Organ> = { starch: 'mouth', protein: 'stomach', fat: 'small' };
    return { predNut, item: picked.name, startOrgan, nut: { why }, score, total };
  };
  const realPlan = (groupCode: string, diff: string) => ({
    groupCode,
    controls: ['녹말 용액의 양과 농도', '아밀레이스 용액의 양', '반응 시간', '온도 외의 조건(pH 등)', '시험관을 충분히 흔들어 섞기'],
    diff,
  });

  /* ---- 1번 김하늘: 모든 단계 완료, CER 공개 ---- */
  const s1 = 0;
  await add(s1, 'order', orderPayload('소장이 가장 길어 영양소가 최종적으로 분해되고 흡수될 시간을 충분히 갖기 때문이다.'));
  const g1 = grid(['starch:mouth', 'starch:small', 'protein:stomach', 'protein:small', 'fat:small']);
  await add(s1, 'predict_tract', predPayload(['starch:mouth', 'starch:small', 'protein:stomach', 'protein:small', 'fat:small'], '단백질은 위에서 펩신이 작용하고 소장에서 트립신이 이어서 작용한다고 생각했다.'));
  await add(s1, 'explain_tract', explainPayload('녹말은 침의 아밀레이스가 입에서 엿당으로 분해하고 소장에서 포도당으로 마무리된다. 지방은 소장에서만 쓸개즙으로 유화된 뒤 라이페이스로 분해된다.', g1));
  await add(s1, 'meal', mealPayload('제육볶음', [], '제육볶음의 단백질은 위와 소장에서 아미노산으로, 지방은 소장에서 지방산과 모노글리세리드로 분해되어 소장 융털에서 흡수된다.'));
  const a1 = quizAnswers([]);
  await add(s1, 'concept_check', { answers: a1, score: quizScore(a1), total: QUIZ.length, wrongTags: [] });
  await add(s1, 'predict_enzyme', { iv: 'temp', controls: ['ph', 'enz'], optTemp: 37, hypo: '아밀레이스는 사람의 체온과 비슷한 37℃에서 가장 활발하게 녹말을 분해할 것이다.', optTempCorrect: true });
  const r1: Cond[] = [37, 0, 70, 20, 90].map(t => makeCond(t, 7, 1, 10));
  let prev: Cond | undefined;
  for (let i = 0; i < r1.length; i++) {
    await add(s1, 'sim_run', runPayload(r1[i], [2, 0, 0, 1, 0][i], i + 1, prev));
    prev = r1[i];
  }
  await add(s1, 'sim_reflect', { bestRun: 1, bestCorrect: true, q1: 0, q1Correct: true, q2: 1, q2Correct: true, concl: '시행 1의 37℃에서 남은 녹말이 가장 적었다. 시행 3의 70℃와 시행 5의 90℃에서는 아밀레이스가 변성되어 녹말이 거의 분해되지 않았다. pH와 효소 양이 같아도 온도만 바꾸면 결과가 크게 달라졌다.', hypoOptTemp: 37 });
  await add(s1, 'real_plan', realPlan('1모둠', '실제 실험에서는 온도를 정확히 유지하기 어렵고 녹말 용액의 농도가 일정하지 않을 수 있다.'));
  const g1Tubes = GROUPS[0].tubes;
  await add(s1, 'compare', { judge: 'partial', reasons: ['눈으로 색을 구분하는 기준이 사람마다 달랐다'], text: '37℃에서는 시뮬레이션과 실제 실험이 모두 황갈색으로 일치했다. 0℃와 70℃에서도 둘 다 진한 청람색이 유지되어 일치했다. 다만 시뮬레이션은 남은 녹말의 양을 숫자로 보여 주고, 실제 실험은 눈으로 색을 구분하므로 정도를 표현하는 기준은 조금 달랐다.', anyDiff: false, agreements: g1Tubes.map((t: any) => ({ temp: t.temp, status: '아이오딘 색 일치', ok: true })) });
  const cer1 = await add(s1, 'cer', { claim: CER_CLAIMS[0], evidence: ['sim-1', 'sim-3', 'real-37', 'real-70'], reasoning: '37℃ 시뮬레이션에서 남은 녹말이 가장 적었고 아이오딘이 황갈색으로 변했다. 70℃ 이상에서는 효소가 변성되어 작용하지 못하므로 녹말이 그대로 남아 청람색을 나타냈다. 실제 실험에서도 37℃에서만 황갈색이 나와 같은 경향을 확인할 수 있었다.', submitted: true, groupCode: '1모둠', claimCorrect: true });
  await store.setPublished(cer1.id, true);

  /* ---- 2번 이준서: CER 승인 대기 ---- */
  const s2 = 1;
  await add(s2, 'order', orderPayload('소장이 길어서 영양소를 충분히 흡수할 수 있기 때문이다.'));
  const g2 = grid(['starch:mouth', 'protein:stomach', 'protein:small', 'fat:small']);
  await add(s2, 'predict_tract', predPayload(['starch:mouth', 'protein:stomach', 'protein:small', 'fat:small'], '단백질은 위에서 소화되고 지방은 소장에서 소화된다고 생각했다.'));
  await add(s2, 'explain_tract', explainPayload('녹말은 입과 소장에서 소화되는데 소장 칸을 빼먹었다. 소장에서 이자 아밀레이스가 남은 녹말을 엿당으로 분해한다.', g2));
  await add(s2, 'meal', mealPayload('잡곡밥', ['잡곡밥:protein'], '밥의 녹말은 입에서 아밀레이스로 엿당이 되고 소장에서 포도당으로 분해되어 흡수된다.'));
  const a2 = quizAnswers([1]);
  await add(s2, 'concept_check', { answers: a2, score: quizScore(a2), total: QUIZ.length, wrongTags: [QUIZ[1].tag] });
  await add(s2, 'predict_enzyme', { iv: 'temp', controls: ['ph', 'enz'], optTemp: 37, hypo: '37℃에서 아밀레이스가 가장 활발하게 작용할 것이다. 사람의 체온과 비슷하기 때문이다.', optTempCorrect: true });
  const r2: Cond[] = [0, 37, 70].map(t => makeCond(t, 7, 1, 10));
  prev = undefined;
  for (let i = 0; i < r2.length; i++) {
    await add(s2, 'sim_run', runPayload(r2[i], [0, 2, 0][i], i + 1, prev));
    prev = r2[i];
  }
  await add(s2, 'sim_reflect', { bestRun: 2, bestCorrect: true, q1: 0, q1Correct: true, q2: 1, q2Correct: true, concl: '시행 2의 37℃에서 가장 많이 분해되었고, 시행 3의 70℃에서는 변성 때문에 거의 분해되지 않았다.', hypoOptTemp: 37 });
  await add(s2, 'real_plan', realPlan('1모둠', '실제 실험은 온도 조절이 어려워 시뮬레이션과 차이가 날 수 있다.'));
  await add(s2, 'compare', { judge: '일치', reasons: ['눈으로 색을 구분하는 기준이 사람마다 달랐다'], text: '0℃와 70℃에서는 둘 다 진한 청람색이 유지되었고, 37℃에서는 둘 다 황갈색으로 변했다. 1모둠 실제 실험은 시뮬레이션과 같은 경향을 보였다.', anyDiff: false, agreements: g1Tubes.map((t: any) => ({ temp: t.temp, status: '아이오딘 색 일치', ok: true })) });
  await add(s2, 'cer', { claim: CER_CLAIMS[0], evidence: ['sim-2', 'sim-3', 'real-37'], reasoning: '37℃에서 남은 녹말이 가장 적었고, 70℃에서는 효소가 변성되어 녹말이 거의 분해되지 않았다. 실제 실험에서도 37℃에서 황갈색이 나왔다.', submitted: true, groupCode: '1모둠', claimCorrect: true });

  /* ---- 3번 박서연: 2차시 진행 중 ---- */
  const s3 = 2;
  await add(s3, 'order', orderPayload('소장이 가장 길어서 영양소가 충분히 분해되고 흡수될 수 있다.'));
  const g3 = grid(['starch:mouth', 'protein:stomach', 'fat:small']);
  await add(s3, 'predict_tract', predPayload(['starch:mouth', 'protein:stomach', 'fat:small'], '녹말은 입, 단백질은 위, 지방은 소장에서 소화된다고 생각했다.'));
  await add(s3, 'explain_tract', explainPayload('단백질은 위뿐 아니라 소장에서도 트립신에 의해 소화된다는 것을 알게 되었다.', g3));
  await add(s3, 'meal', mealPayload('달걀찜', ['달걀찜:fat'], '달걀찜의 단백질은 위와 소장에서 분해되어 아미노산으로 흡수된다.'));
  await add(s3, 'predict_enzyme', { iv: 'temp', controls: ['ph', 'enz'], optTemp: 50, hypo: '온도가 높을수록 효소가 활발해져서 50℃가 가장 좋을 것이다.', optTempCorrect: false });
  await add(s3, 'sim_run', runPayload(makeCond(50), 2, 1));
  await add(s3, 'sim_run', runPayload(makeCond(37), 2, 2, makeCond(50)));
  await add(s3, 'sim_run', runPayload(makeCond(90), 1, 3, makeCond(37)));

  /* ---- 4번 최민준: 오개념이 뚜렷, 3차시에서 주장 오류 ---- */
  const s4 = 3;
  await add(s4, 'order', orderPayload('소장이 길어서 영양소를 많이 흡수하기 때문이다.'));
  const g4 = grid(['starch:mouth', 'starch:stomach', 'starch:small', 'protein:stomach', 'protein:small', 'fat:mouth', 'fat:stomach', 'fat:small']);
  await add(s4, 'predict_tract', predPayload(['starch:mouth', 'starch:stomach', 'starch:small', 'protein:stomach', 'protein:small', 'fat:mouth', 'fat:stomach', 'fat:small'], '지방은 쓸개즙이 분해하므로 입과 위에서도 소화된다고 생각했다.'));
  await add(s4, 'explain_tract', explainPayload('쓸개즙이 지방을 분해한다고 생각했는데, 쓸개즙은 유화만 돕고 실제 분해는 라이페이스가 소장에서 한다는 것을 알았다.', g4));
  await add(s4, 'meal', mealPayload('제육볶음', ['제육볶음:starch', '달걀찜:starch'], '고기의 단백질은 위에서 소화되고 지방은 쓸개즙이 분해한다.'));
  const a4 = quizAnswers([0, 1, 3, 5]);
  await add(s4, 'concept_check', { answers: a4, score: quizScore(a4), total: QUIZ.length, wrongTags: [QUIZ[0].tag, QUIZ[1].tag, QUIZ[3].tag, QUIZ[5].tag] });
  await add(s4, 'predict_enzyme', { iv: 'temp', controls: ['ph', 'enz'], optTemp: 70, hypo: '온도가 높을수록 효소가 더 활발하게 작용하므로 70℃에서 가장 잘 분해될 것이다.', optTempCorrect: false });
  const r4: Cond[] = [makeCond(37), makeCond(70), makeCond(37, 3)];
  prev = undefined;
  for (let i = 0; i < r4.length; i++) {
    const changedMore = i === 2;
    const payload = runPayload(r4[i], i === 0 ? 2 : 2, i + 1, prev);
    if (changedMore) { payload.changed = ['temp', 'ph']; payload.controlled = false; }
    await add(s4, 'sim_run', payload);
    prev = r4[i];
  }
  await add(s4, 'sim_reflect', { bestRun: 1, bestCorrect: false, q1: 0, q1Correct: true, q2: 0, q2Correct: false, concl: '37℃에서 옅은 청람색으로 일부만 분해되었고 70℃는 거의 분해되지 않았다. 온도가 높을수록 더 잘 분해될 것이라 생각했는데 시뮬레이션 결과는 달랐다.', hypoOptTemp: 70 });
  await add(s4, 'real_plan', realPlan('2모둠', '실험 온도를 정확히 맞추기 어렵다.'));
  await add(s4, 'compare', { judge: 'diff', reasons: ['실제 실험에서 온도를 일정하게 유지하기 어려웠다', '시뮬레이션과 실제 실험의 반응 시간이 달랐다'], text: '시뮬레이션에서는 37℃에서 옅은 청람색으로 일부만 분해되었는데, 실제 실험에서는 37℃가 황갈색으로 더 많이 분해되어 있었다. 70℃ 시뮬레이션은 진한 청람색이었고 실제 90℃도 청람색이라 높은 온도에서는 둘 다 거의 분해되지 않았다.', anyDiff: true, agreements: [{ temp: 37, status: '다름(시뮬레이션: 옅은 청람색)', ok: false }, { temp: 20, status: '시뮬레이션에 같은 온도 시행 없음' }, { temp: 90, status: '시뮬레이션에 같은 온도 시행 없음' }] });
  await add(s4, 'cer', { claim: CER_CLAIMS[3], evidence: ['sim-1', 'sim-2', 'real-37'], reasoning: '37℃와 70℃ 모두 아이오딘이 황갈색이 나왔으므로 높은 온도인 70℃ 이상에서 가장 잘 분해된다고 생각했다. 실제 실험에서도 37℃에서 황갈색이 나왔다.', submitted: true, groupCode: '2모둠', claimCorrect: false });

  /* ---- 5번 정다은: CER 제출·승인 대기, 2모둠 ---- */
  const s5 = 4;
  await add(s5, 'order', orderPayload('소장이 길어서 영양소가 충분히 분해되고 흡수될 시간이 있기 때문이다.'));
  const g5 = grid(['starch:mouth', 'starch:small', 'protein:stomach', 'protein:small', 'fat:small']);
  await add(s5, 'predict_tract', predPayload(['starch:mouth', 'starch:small', 'protein:stomach', 'protein:small', 'fat:small'], '녹말은 침과 이자액의 아밀레이스, 단백질은 위의 펩신과 소장의 트립신이 소화한다고 생각했다.'));
  await add(s5, 'explain_tract', explainPayload('지방은 소장에서만 소화된다. 쓸개즙은 효소가 아니라 지방을 유화하여 라이페이스의 작용을 돕는다.', g5));
  await add(s5, 'meal', mealPayload('감자조림', [], '감자조림의 녹말은 입에서 엿당으로, 소장에서 포도당으로 분해되어 흡수된다.'));
  const a5 = quizAnswers([]);
  await add(s5, 'concept_check', { answers: a5, score: quizScore(a5), total: QUIZ.length, wrongTags: [] });
  await add(s5, 'predict_enzyme', { iv: 'temp', controls: ['ph', 'enz'], optTemp: 37, hypo: '효소는 체온과 비슷한 37℃에서 가장 활발하게 작용할 것이다.', optTempCorrect: true });
  const r5: Cond[] = [37, 20, 70].map(t => makeCond(t, 7, 1, 10));
  prev = undefined;
  for (let i = 0; i < r5.length; i++) {
    await add(s5, 'sim_run', runPayload(r5[i], [2, 1, 0][i], i + 1, prev));
    prev = r5[i];
  }
  await add(s5, 'sim_reflect', { bestRun: 1, bestCorrect: true, q1: 0, q1Correct: true, q2: 1, q2Correct: true, concl: '시행 1의 37℃에서만 녹말이 거의 분해되었다. 20℃는 효소가 변성되지 않았지만 작용이 느리고, 70℃는 변성되어 작용하지 못했다.', hypoOptTemp: 37 });
  await add(s5, 'real_plan', realPlan('2모둠', '실제 실험에서는 온도 유지가 어렵고 베네딕트 반응의 가열 정도가 달라질 수 있다.'));
  const t5 = GROUPS[1].tubes;
  await add(s5, 'compare', { judge: 'partial', reasons: ['눈으로 색을 구분하는 기준이 사람마다 달랐다'], text: '20℃와 37℃에서는 시뮬레이션과 실제 실험이 모두 일치했다. 90℃는 시뮬레이션에 같은 온도 시행이 없어 직접 비교하지 못했지만, 70℃ 시뮬레이션과 마찬가지로 거의 분해되지 않았다.', anyDiff: false, agreements: t5.map((t: any) => ({ temp: t.temp, status: '아이오딘 색 일치', ok: true })) });
  await add(s5, 'cer', { claim: CER_CLAIMS[0], evidence: ['sim-1', 'sim-3', 'real-37', 'real-90'], reasoning: '37℃에서 녹말이 가장 많이 분해되었고, 70℃ 이상에서는 효소가 변성되어 작용하지 못했다. 실제 실험에서도 37℃에서 아이오딘이 황갈색으로 변했고 90℃에서는 청람색이 유지되었다.', submitted: true, groupCode: '2모둠', claimCorrect: true });

  /* ---- 6번 한지우: 막 입장해서 순서 활동만 제출 ---- */
  await add(5, 'order', orderPayload('소장이 길어서 영양소를 충분히 흡수하기 위해서이다.'));

  /* ---- 동료 평가(댓글) ---- */
  const haneulCers = await store.records(code, students[s1].id);
  const cerHaneul = haneulCers.filter(r => r.kind === 'cer').pop();
  if (cerHaneul) {
    // 2번, 5번이 1번의 공개 결론에 댓글
    await add(1, 'peer_comment', { targetId: cerHaneul.id, targetName: '1번 김하늘', tag: '근거가 분명해요', text: '시뮬레이션과 실제 실험 자료를 모두 근거로 들어서 설득력이 있어요.', cerClaim: CER_CLAIMS[0] });
    await add(4, 'peer_comment', { targetId: cerHaneul.id, targetName: '1번 김하늘', tag: '설명이 이해하기 쉬워요', text: '70℃에서 효소가 변성된다는 설명이 이해하기 쉬웠어요.', cerClaim: CER_CLAIMS[0] });
  }

  /* ---- 모둠 실제 실험 ---- */
  for (const g of GROUPS) {
    await store.saveGroupResult({ class_code: code, group_code: g.code, tubes: g.tubes, note: g.note, submitted_by: g.code === '1모둠' ? '1번 김하늘' : g.code === '2모둠' ? '5번 정다은' : '3번 박서연' });
  }

  /* ---- 루브릭 평가 예시 ---- */
  const scores: { si: number; key: string; level: number; memo: string }[] = [
    { si: 0, key: 'design', level: 3, memo: '독립변인과 통제변인을 정확히 구분하고 5회의 시행을 설계함.' },
    { si: 0, key: 'data', level: 3, memo: '시행 결과의 경향과 예측 차이를 근거로 해석함.' },
    { si: 0, key: 'claim', level: 3, memo: '시뮬레이션과 실제 실험 근거를 연결해 효소의 변성 개념으로 추론함.' },
    { si: 0, key: 'overall', level: 0, memo: '변인 통제를 스스로 설계하고 실제 실험과 시뮬레이션의 차이를 효소의 작용으로 설명함. 모둠 실험에서 온도 유지의 어려움을 근거로 제시함.' },
    { si: 1, key: 'design', level: 2, memo: '통제변인은 맞게 골랐으나 시행 수가 3회로 적음.' },
    { si: 1, key: 'data', level: 2, memo: '경향은 설명했으나 예측과의 차이 설명이 부족함.' },
    { si: 1, key: 'claim', level: 2, memo: '자료를 근거로 주장함.' },
    { si: 1, key: 'overall', level: 0, memo: '기본적인 탐구 과정을 수행함. 해석 단계에서 근거를 더 풍부하게 제시할 필요가 있음.' },
    { si: 3, key: 'design', level: 1, memo: 'pH와 온도를 동시에 바꾼 시행이 있어 변인 통제가 되지 않음.' },
    { si: 3, key: 'data', level: 1, memo: '아이오딘 반응 해석은 가능하나 0℃와 70℃의 까닭을 구분하지 못함.' },
    { si: 3, key: 'claim', level: 1, memo: '근거와 주장이 맞지 않음. 70℃ 이상에서 효소가 변성된다는 개념 재지도 필요.' },
    { si: 3, key: 'overall', level: 0, memo: '쓸개즙의 작용과 고온에서의 효소 변성에 대한 오개념이 있음. 개별 피드백 후 재평가 예정.' },
    { si: 4, key: 'design', level: 3, memo: '변인을 하나만 바꾸어 시행함.' },
    { si: 4, key: 'data', level: 3, memo: '온도에 따른 효소 작용 차이를 잘 설명함.' },
    { si: 4, key: 'claim', level: 3, memo: '근거를 4개 선택하고 효소의 변성 개념으로 추론함.' },
    { si: 4, key: 'overall', level: 0, memo: '탐구 설계와 결론 도출이 모두 우수함. 오개념 없이 정확하게 이해하고 있음.' },
  ];
  for (const s of scores) {
    await store.saveScore({ class_code: code, student_id: students[s.si].id, rubric_key: s.key, level: s.level, memo: s.memo });
  }

  return code;
}

export const DEMO_META = {
  className: '2학년 3반 (데모)',
  rubric: DEFAULT_RUBRIC,
  quizTags: QUIZ_TAGS,
  nutrients: NUTRIENTS as readonly Nutrient[],
};
