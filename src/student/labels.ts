export const DEG_LABEL = ['거의 분해되지 않음', '일부 분해됨', '많이 분해됨'] as const;
export function degOf(remaining: number) { return remaining >= 0.7 ? 0 : remaining >= 0.3 ? 1 : 2; }
