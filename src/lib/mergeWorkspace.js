const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function mergeObject(base = {}, draft = {}, remote = {}) {
  const result = { ...remote };
  for (const key of new Set([...Object.keys(base), ...Object.keys(draft)])) {
    if (same(base[key], draft[key])) continue;
    if (Object.hasOwn(draft, key)) result[key] = draft[key];
    else delete result[key];
  }
  return result;
}

function mergeRecords(base = [], draft = [], remote = []) {
  const original = new Map(base.map((item) => [item.id, item]));
  const changed = new Map(draft.map((item) => [item.id, item]));
  const result = new Map(remote.map((item) => [item.id, item]));

  for (const item of base) {
    if (!changed.has(item.id)) result.delete(item.id);
  }
  for (const item of draft) {
    const before = original.get(item.id);
    if (!before) result.set(item.id, item);
    else if (!same(before, item) && result.has(item.id))
      result.set(item.id, mergeObject(before, item, result.get(item.id)));
  }
  return [...result.values()];
}

export function mergeWorkspace(base, draft, remote) {
  if (!base) return draft;
  const result = mergeObject(base, draft, remote);
  result.ideas = mergeRecords(base.ideas, draft.ideas, remote.ideas);
  result.contents = mergeRecords(base.contents, draft.contents, remote.contents)
    .filter((content) => result.ideas.some((idea) => idea.id === content.ideaId));
  return result;
}

export const sameWorkspace = same;
