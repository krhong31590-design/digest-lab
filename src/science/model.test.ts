import { describe, it, expect } from 'vitest';
import * as m from './model';
describe('모델', () => {
  it('최적 조건에서 녹말이 가장 많이 분해된다', () => {
    const opt = m.starchRemaining({ ...m.BASE });
    for (const T of m.TEMPS) expect(m.starchRemaining({ ...m.BASE, temp: T })).toBeGreaterThanOrEqual(opt - 1e-9);
    for (const p of m.PHS) expect(m.starchRemaining({ ...m.BASE, ph: p })).toBeGreaterThanOrEqual(opt - 1e-9);
  });
  it('효소가 없으면 변화가 없다', () => { expect(m.starchRemaining({ ...m.BASE, enz: 0 })).toBe(1); });
  it('고온에서는 변성되어 활성이 0, 저온은 0보다 큼', () => {
    expect(m.tempActivity(90)).toBe(0); expect(m.tempActivity(70)).toBe(0); expect(m.tempActivity(0)).toBeGreaterThan(0);
  });
  it('효소 양이 많을수록 분해가 빠르다', () => {
    expect(m.starchRemaining({ ...m.BASE, enz: 2 })).toBeLessThan(m.starchRemaining({ ...m.BASE, enz: 1 }));
  });
  it('색 방향이 일관된다', () => {
    const none = m.starchRemaining({ ...m.BASE, enz: 0 });
    expect(m.iodineColor(none)).toBe(m.IODINE_COLORS[0]); expect(m.benedictColor(none)).toBe(m.BENEDICT_COLORS[0]);
    expect(m.benedictColor(m.starchRemaining({ ...m.BASE, enz: 2, time: 10 }))).not.toBe(m.BENEDICT_COLORS[0]);
  });
  it('변인 비교', () => { expect(m.changedVars(m.BASE, { ...m.BASE, temp: 0, ph: 3 })).toEqual(['temp', 'ph']); });
});
