export function clueView(entry, category, mode) {
  const riddle = entry?.riddle ?? null;
  const allowed = category?.categories
    ? category.categories.filter((name) => !category.excludedCategories.includes(name)) : null;
  const label = allowed && entry?.categories && !allowed.includes(entry.category)
    ? entry.categories.find((name) => allowed.includes(name)) ?? entry.category
    : entry?.category ?? category?.category ?? category;
  return {
    category: mode === 'riddle' && riddle ? null : label,
    riddle: mode === 'category' ? null : riddle,
    ...(mode !== 'category' && !riddle ? { missingRiddle: true } : {}),
  };
}
