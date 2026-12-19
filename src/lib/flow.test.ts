import { describe, it, expect, beforeEach } from 'vitest';
import { localStore } from './localStore';
import { buildCsv } from '../teacher/Teacher';
import { DEFAULT_RUBRIC } from './types';
import { lesson1Complete } from '../student/context';

const mem: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => (k in mem ? mem[k] : null),
  setItem: (k: string, v: string) => { mem[k] = v; },
  removeItem: (k: string) => { delete mem[k]; },
};

describe('체험 모드 전체 흐름', () => {
  beforeEach(() => { for (const k of Object.keys(mem)) delete mem[k]; });

  it('학급 생성 → 학생 입장 → 기록 → 공개 승인 → 모둠 → CSV', async () => {
    expect(await localStore.teacherLogin('t@school.kr', '123456', false)).toBeNull();
    expect(await localStore.teacherSession()).toBe(true);
    const cls = await localStore.createClass('2학년 3반');
    expect(cls.code).toMatch(/^\d{4}$/);

    const s1 = await localStore.joinClass(cls.code, 1, '김과학');
    const s2 = await localStore.joinClass(cls.code, 2, '이실험');
    expect(s1 && s2).toBeTruthy();
    // 같은 번호에 다른 이름은 거절, 같은 이름은 재입장
    expect(await localStore.joinClass(cls.code, 1, '다른이름')).toBeNull();
    expect((await localStore.joinClass(cls.code, 1, '김과학'))!.id).toBe(s1!.id);

    const r1 = await localStore.addRecord({ class_code: cls.code, student_id: s1!.id, kind: 'predict_tract', payload: { grid: { 'starch:mouth': true, 'starch:stomach': true }, why: '이유입니다 충분히 길게' } });
    expect(r1.published).toBe(false);
    await localStore.addRecord({ class_code: cls.code, student_id: s2!.id, kind: 'cer', payload: { claim: '아밀레이스는 37℃ 부근에서 녹말을 가장 잘 분해한다.', evidence: ['sim-1', 'real-37'], reasoning: '37℃에서 남은 녹말이 가장 적었고 실제 실험에서도 황갈색이었다.', claimCorrect: true } });
    expect(await localStore.publishedRecords(cls.code)).toHaveLength(0);
    await localStore.setPublished(r1.id, true); // CER가 아닌 기록은 갤러리에 나오지 않음
    expect(await localStore.publishedRecords(cls.code)).toHaveLength(0);
    const cer = (await localStore.records(cls.code, s2!.id))[0];
    await localStore.setPublished(cer.id, true);
    expect(await localStore.publishedRecords(cls.code)).toHaveLength(1);

    await localStore.addRecord({ class_code: cls.code, student_id: s1!.id, kind: 'peer_comment', payload: { targetId: cer.id, targetName: '2번 이실험', tag: '근거가 분명해요', text: '시행 번호를 근거로 들어 좋아요' } });
    expect((await localStore.records(cls.code)).filter(r => r.kind === 'peer_comment')).toHaveLength(1);

    await localStore.saveGroupResult({ class_code: cls.code, group_code: '1모둠', tubes: [{ temp: 37, iodine: '황갈색(아이오딘-아이오딘화 칼륨 용액 색)', benedict: '황적색', obs: '37℃만 황갈색' }], note: '잘 됨', submitted_by: '1번 김과학' });
    await localStore.saveGroupResult({ class_code: cls.code, group_code: '1모둠', tubes: [{ temp: 37, iodine: '황갈색(아이오딘-아이오딘화 칼륨 용액 색)', benedict: '황적색', obs: '수정' }], note: '수정됨', submitted_by: '1번 김과학' });
    const g = await localStore.groupResult(cls.code, '1모둠');
    expect(g?.note).toBe('수정됨');

    await localStore.saveScore({ class_code: cls.code, student_id: s1!.id, rubric_key: 'design', level: 2, memo: '통제변인을 바르게 골랐음' });
    await localStore.saveScore({ class_code: cls.code, student_id: s1!.id, rubric_key: 'design', level: 3, memo: '수정 메모' });
    const sc = await localStore.scores(cls.code);
    expect(sc).toHaveLength(1); expect(sc[0].level).toBe(3);

    const csv = buildCsv(cls, await localStore.students(cls.code), await localStore.records(cls.code), await localStore.groupResults(cls.code), sc);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('김과학'); expect(csv).toContain('수정 메모'); expect(csv).toContain('1모둠');
    expect(csv).toContain('아밀레이스는 37℃ 부근에서 녹말을 가장 잘 분해한다.');
    expect(DEFAULT_RUBRIC).toHaveLength(3);
  });

  it('1차시 활동 1~4를 모두 마쳐야 2·3차시가 열린다', () => {
    const mk = (kind: any, payload: any = {}) => ({ id: kind + Math.random(), class_code: '1234', student_id: 's1', kind, payload, published: false, created_at: new Date().toISOString() } as any);
    let rs = [mk('order'), mk('explain_tract'), mk('meal', { predNut: { a: 'starch' } })];
    expect(lesson1Complete(rs)).toBe(false); // 급식 최종 제출 전
    rs = [mk('order'), mk('explain_tract'), mk('meal', { nut: { why: '이유입니다 충분히 길게' } }), mk('concept_check')];
    expect(lesson1Complete(rs)).toBe(true);
  });
});
