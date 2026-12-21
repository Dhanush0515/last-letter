import { DIFFICULTIES } from './words.js';
import { NAMED_CATEGORIES, normalizeWordFilters } from './word-filters.js';

const preferredGroups = {
  Vocabulary: ['General English'],
  Entertainment: ['Gaming', 'Anime and Manga', 'Movies', 'TV Series', 'Famous Characters'],
  'Places and culture': ['Geography', 'History', 'Mythology', 'Food and Drinks'],
  'India and Karnataka': ['Indian Cinema', 'Kannada Cinema', 'Indian Cuisine', 'Indian Geography',
    'Indian History', 'Indian Culture & Festivals', 'Karnataka Special'],
  'Special interests': ['Football', 'Automobiles & Motorsport', 'Computers & Programming', 'Brands & Logos', 'Everyday Objects'],
  'Fiction and fandom': ['Marvel & DC', 'Pokemon', 'Mythical Creatures'],
  'People and places': ['Music & Artists', 'Professions', 'Countries & Capitals', 'Celebrities', 'Technology & Gadgets'],
  'Internet and entertainment': ['Gen Z Slang', 'Social Media', 'YouTubers & Streamers', 'Gaming Characters', 'Popular TV & Netflix Shows'],
  'Internet slang and memes': ['Gaming Slang', 'Indian Memes', 'Kannada Memes & Slang', 'Cricket Memes & Nicknames'],
  'Everyday and nostalgic': ['Fast Food & Snacks', 'Things Everyone Knows', 'Emoji Phrases', 'Nostalgia & Childhood'],
  'Indian internet': ['Indian Content Creators'],
  'Comics': ['Superheroes & Villains'],
  'Science and sports': ['Animals', 'Science and Technology', 'Sports', 'Cricket', 'IPL'],
};
const other = NAMED_CATEGORIES.filter((name) => !Object.values(preferredGroups).flat().includes(name));
const groups = { ...preferredGroups, 'Other categories': other };

export function wordFilterControls(settings) {
  const { categories, excludedCategories, difficulties } = normalizeWordFilters(settings);
  const include = (name) => categories.includes(name) ? 'checked' : '';
  const exclude = (name) => excludedCategories.includes(name) ? 'checked' : '';
  const categoryRows = Object.entries(groups).map(([group, names]) => {
    const visible = names.filter((name) => NAMED_CATEGORIES.includes(name));
    if (!visible.length) return '';
    return `<fieldset class="filter-group" data-category-group>
      <legend>${group}</legend>
      ${visible.map((name) =>
        `<div class="filter-row" data-category-name="${name}">
          <label class="filter-include"><input type="checkbox" name="categories" value="${name}" ${include(name)}><span>${name}</span></label>
          <label class="filter-exclude"><input type="checkbox" name="excludedCategories" value="${name}" aria-label="Exclude ${name}" ${exclude(name)}><span>Exclude</span></label>
        </div>`).join('')}
    </fieldset>`;
  }).join('');
  return `<details class="word-filter-panel">
    <summary><span data-category-summary></span></summary>
    <div class="filter-tools">
      <label>Search categories<input type="search" id="category-search" data-category-search placeholder="Find a category" autocomplete="off"></label>
      <button type="button" class="online-button" data-select-categories="all">Select all</button>
      <button type="button" class="online-button" data-select-categories="none">Clear all</button>
    </div>
    <div class="filter-groups">${categoryRows}</div>
    <p class="filter-empty" data-category-empty role="status" hidden>No categories match your search.</p>
  </details>
  <fieldset class="word-filter-panel difficulty-panel">
    <legend>Difficulty</legend>
    <div class="filter-options">
      ${DIFFICULTIES.map((name) => `<label><input type="checkbox" name="difficulties" value="${name}" ${difficulties.includes(name) ? 'checked' : ''}><span>${name}</span></label>`).join('')}
      <label><input type="checkbox" id="mixed-difficulty" data-mixed-difficulty ${difficulties.length === DIFFICULTIES.length ? 'checked' : ''}><span>Mixed</span></label>
    </div>
  </fieldset>`;
}

export function selectedWordFilters(form) {
  const data = new FormData(form);
  return {
    categories: data.getAll('categories'),
    excludedCategories: data.getAll('excludedCategories'),
    difficulties: data.getAll('difficulties'),
  };
}

export function refreshFilterControls(form) {
  const selected = [...form.querySelectorAll('[name=categories]:checked')].map(({ value }) => value);
  const excluded = new Set([...form.querySelectorAll('[name=excludedCategories]:checked')].map(({ value }) => value));
  const included = selected.filter((name) => !excluded.has(name));
  const count = included.length;
  form.querySelector('[data-category-summary]').textContent = count === NAMED_CATEGORIES.length
    ? `Categories · All ${count}` : count === 1 ? `Categories · ${included[0]}` : `Categories · ${count} selected`;
  const mixed = form.querySelector('[data-mixed-difficulty]');
  mixed.checked = form.querySelectorAll('[name=difficulties]:checked').length === DIFFICULTIES.length;
}

export function bindFilterControls(form) {
  form.addEventListener('input', ({ target }) => {
    if (!target.matches('[data-category-search]')) return;
    const search = target.value.trim().toLowerCase();
    for (const group of form.querySelectorAll('[data-category-group]')) {
      for (const row of group.querySelectorAll('[data-category-name]')) {
        row.hidden = !row.dataset.categoryName.toLowerCase().includes(search);
      }
      group.hidden = !group.querySelector('[data-category-name]:not([hidden])');
    }
    form.querySelector('[data-category-empty]').hidden = Boolean(form.querySelector('[data-category-group]:not([hidden])'));
    form.querySelector('.filter-groups').scrollTop = 0;
  });
  form.addEventListener('click', ({ target }) => {
    if (!target.matches('[data-select-categories]')) return;
    for (const checkbox of form.querySelectorAll('[name=categories], [name=excludedCategories]')) {
      checkbox.checked = checkbox.name === 'categories' && target.dataset.selectCategories === 'all';
    }
    form.dispatchEvent(new Event('change', { bubbles: true }));
  });
  form.addEventListener('change', ({ target }) => {
    if (target.matches('[data-mixed-difficulty]')) {
      for (const checkbox of form.querySelectorAll('[name=difficulties]')) checkbox.checked = target.checked;
    }
    refreshFilterControls(form);
  });
  refreshFilterControls(form);
}
