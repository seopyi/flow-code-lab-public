export type StudyState = {
  version: 1;
  notes: Record<string, string>;
  read: string[];
};
export const storageKey = 'flow-study:v1';
export const emptyState = (): StudyState => ({ version: 1, notes: {}, read: [] });

export function parseStudyState(text: string): StudyState {
  if (text.length > 1_000_000) throw new Error('학습 파일은 1MB 이하로 가져와 주세요.');
  const data: unknown = JSON.parse(text);
  if (!data || typeof data !== 'object') throw new Error('학습 기록 형식을 확인해 주세요.');
  const value = data as Record<string, unknown>;
  if (value.version !== 1 || !value.notes || typeof value.notes !== 'object' || Array.isArray(value.notes) || !Array.isArray(value.read)) {
    throw new Error('Flow 학습실에서 내보낸 기록을 선택해 주세요.');
  }
  const entries = Object.entries(value.notes);
  if (entries.length > 2000 || value.read.length > 2000) throw new Error('학습 항목 수가 너무 많습니다.');
  for (const [key, note] of entries) {
    if (!/^(signup|login|session)\/[a-z0-9-]+$/.test(key) || typeof note !== 'string' || note.length > 20000) {
      throw new Error('메모의 항목이나 길이를 확인해 주세요.');
    }
  }
  if (value.read.some(key => typeof key !== 'string' || !/^(signup|login|session)\/[a-z0-9-]+$/.test(key))) {
    throw new Error('읽기 기록 형식을 확인해 주세요.');
  }
  return { version: 1, notes: Object.fromEntries(entries) as Record<string, string>, read: [...new Set(value.read as string[])] };
}

export function mergeStudyState(current: StudyState, incoming: StudyState): StudyState {
  return { version: 1, notes: { ...current.notes, ...incoming.notes }, read: [...new Set([...current.read, ...incoming.read])] };
}
