import { describe, it, expect, beforeEach } from 'vitest';
import { localStore } from './localStore';
import { seedDemo } from './demo';
import { buildCsv } from '../teacher/Teacher';
import { QUIZ } from '../science/content';

const mem: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => (k in mem ? mem[k] : null),
  setItem: (k: string, v: string) => { mem[k] = v; },
  removeItem: (k: string) => { delete mem[k]; },
};

describe('데모 학급 데이터', () => {
  beforeEach(() => { for (const k of Object.keys(mem)) delete mem[k]; });

  it('학생·기록·모둠·평가·공개 결론이 만들어진다', async () => {
    await localStore.teacherLogin('t@school.kr', '123456', false);
    const code = await seedDemo(localStore);
    const cls = await localStore.getClass(code);
    expect(cls?.name).toContain('데모');

    const students = await localStore.students(code);
    expect(students).toHaveLength(6);

    const recs = await localStore.records(code);
    expect(recs.some(r => r.kind === 'order')).toBe(true);
    expect(recs.some(r => r.kind === 'concept_check')).toBe(true);
    expect(recs.some(r => r.kind === 'sim_run')).toBe(true);
    expect(recs.some(r => r.kind === 'cer')).toBe(true);
    expect(recs.some(r => r.kind === 'peer_comment')).toBe(true);

    // 개념 확인 문항 수와 저장된 점수 범위가 맞다
    const quiz = recs.filter(r => r.kind === 'concept_check').map(r => r.payload);
    expect(quiz.length).toBeGreaterThanOrEqual(3);
    for (const q of quiz) { expect(q.total).toBe(QUIZ.length); expect(q.score).toBeGreaterThanOrEqual(0); expect(q.score).toBeLessThanOrEqual(QUIZ.length); }

    // 공개 승인된 CER 1개, 승인 대기 CER 존재
    const cers = recs.filter(r => r.kind === 'cer');
    expect(cers.length).toBeGreaterThanOrEqual(3);
    expect((await localStore.publishedRecords(code)).length).toBe(1);

    // 모둠 실제 실험 3개(각 3개 온도)
    const groups = await localStore.groupResults(code);
    expect(groups).toHaveLength(3);
    for (const g of groups) expect(g.tubes.length).toBeGreaterThanOrEqual(2);

    // 루브릭 평가 + 종합 메모
    const scores = await localStore.scores(code);
    expect(scores.some(s => s.rubric_key === 'overall')).toBe(true);
    expect(scores.some(s => s.rubric_key === 'design')).toBe(true);

    // CSV 내보내기에 데모 자료가 들어간다
    const csv = buildCsv(cls!, students, recs, groups, scores);
    expect(csv).toContain('김하늘');
    expect(csv).toContain('개념확인점수');
    expect(csv).toContain('1모둠');
    expect(csv).toContain('아밀레이스는 37℃ 부근에서 녹말을 가장 잘 분해한다.');
  });
});
