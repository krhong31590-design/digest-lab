import { describe, it, expect } from 'vitest';
import { QUIZ, quizScore, CELL_FEEDBACK, MISCONCEPTION_LIST } from './content';
import { NUTRIENTS, ORGANS } from './model';

describe('과학 내용 보강 자료', () => {
  it('개념 확인 문항은 모두 4지선다이고 정답 번호가 범위 안에 있다', () => {
    expect(QUIZ.length).toBeGreaterThanOrEqual(6);
    for (const q of QUIZ) {
      expect(q.options).toHaveLength(4);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(q.options.length);
      expect(q.explanation.length).toBeGreaterThan(10);
    }
  });
  it('개념 확인 점수 계산이 맞다', () => {
    const all: Record<string, number> = {};
    for (const q of QUIZ) all[q.id] = q.answer;
    expect(quizScore(all)).toBe(QUIZ.length);
    const wrong: Record<string, number> = { ...all, [QUIZ[0].id]: (QUIZ[0].answer + 1) % 4 };
    expect(quizScore(wrong)).toBe(QUIZ.length - 1);
    expect(quizScore({})).toBe(0);
  });
  it('모든 영양소×소화 기관 조합에 교정 피드백이 있다', () => {
    for (const n of NUTRIENTS) for (const o of ORGANS) {
      expect(CELL_FEEDBACK[n][o]).toBeTruthy();
      expect(CELL_FEEDBACK[n][o].length).toBeGreaterThan(15);
    }
  });
  it('오개념 목록의 바른 설명이 비어 있지 않다', () => {
    expect(MISCONCEPTION_LIST.length).toBeGreaterThanOrEqual(6);
    for (const m of MISCONCEPTION_LIST) { expect(m.wrong.length).toBeGreaterThan(5); expect(m.right.length).toBeGreaterThan(15); }
  });
});
