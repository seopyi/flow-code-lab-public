import catalog from './generated/sources.json' with { type: 'json' };

export const sources = catalog;
export type SourceKey = keyof typeof sources;
export type StepKind = 'call' | 'return' | 'condition' | 'state' | 'error';
export type LessonId = 'signup' | 'login' | 'session';
export type SourceRef = { file: SourceKey; match: string; scope?: string; before?: number; after?: number };
export type Design = { title: string; why: string; cost: string; question: string; answer: string };
export type Step = {
  id: string; title: string; from: string; to: string; kind: StepKind; depth: number;
  ref: SourceRef; detail: string; input: string; output: string; next: string;
  design: string; related?: { lesson: LessonId; step: string; label: string };
};
export type Scenario = { id: string; label: string; summary: string; steps: string[] };
export type Lesson = {
  id: LessonId; number: string; title: string; subtitle: string; endpoint: string;
  introduction: string; scenarios: Scenario[];
};

export function locateSource(ref: SourceRef, full = false) {
  const source = sources[ref.file];
  const lines = source.code.split('\n');
  const scopeOffset = ref.scope ? source.code.indexOf(ref.scope) : 0;
  const offset = scopeOffset < 0 ? -1 : source.code.indexOf(ref.match, scopeOffset);
  if (offset < 0) throw new Error(`코드 위치를 다시 확인해야 합니다: ${source.path} / ${ref.match}`);
  const focus = source.code.slice(0, offset).split('\n').length;
  const focusEnd = focus + ref.match.split('\n').length - 1;
  const first = full ? 1 : Math.max(1, focus - (ref.before ?? 3));
  const last = full ? lines.length : Math.min(lines.length, focusEnd + (ref.after ?? 5));
  return { ...source, focus, focusEnd, first, last,
    lines: lines.slice(first - 1, last).map((text, index) => ({ number: first + index, text, active: first + index >= focus && first + index <= focusEnd })) };
}

export const kindLabels: Record<StepKind, string> = {
  call: '호출 ↓', return: '반환 ↑', condition: '조건 분기', state: '상태 변화', error: '예외 경로',
};
