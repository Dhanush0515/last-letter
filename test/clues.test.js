import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bindRiddle, clueDisplay } from '../src/clue-display.js';
import { clueFor } from '../src/clues.js';

test('clue modes omit undisplayed content and unwritten answers use category-only', () => {
  const answer = 'Secret Phrase';
  const hidden = clueFor(answer, 'General English', 'category');
  assert.deepEqual(hidden, { category: 'General English', riddle: null });
  assert.doesNotMatch(clueDisplay(hidden, true), /reading-riddle/);
  const clue = clueFor(answer, 'General English', 'riddle');
  assert.deepEqual(clue, { category: 'General English', riddle: null, missingRiddle: true });
});

class RevealControl extends EventTarget {
  attributes = new Map([['aria-expanded', 'false']]);
  text = { setAttribute: (name, value) => { this.text[name] = value; } };
  parentElement = { querySelector: () => this.text };
  getAttribute(name) { return this.attributes.get(name); }
  setAttribute(name, value) { this.attributes.set(name, value); }
  removeAttribute(name) { this.attributes.delete(name); }
  fire(event, details) { this.dispatchEvent(Object.assign(new Event(event), details)); }
}

test('touch toggles freely, mouse exit conceals, and keyboard can close the same clue', () => {
  const control = new RevealControl();
  bindRiddle(control);
  for (let visit = 0; visit < 3; visit++) {
    control.fire('pointerenter', { pointerType: 'touch' });
    assert.equal(control.getAttribute('aria-expanded'), 'false');
    control.fire('click');
    assert.equal(control.getAttribute('aria-expanded'), 'true');
    assert.equal(control.text['aria-hidden'], 'false');
    assert.equal(control.getAttribute('aria-describedby'), 'starting-riddle-text');
    control.fire('pointerleave', { pointerType: 'touch' });
    assert.equal(control.getAttribute('aria-expanded'), 'true');
    control.fire('click');
    assert.equal(control.getAttribute('aria-expanded'), 'false');
  }
  control.fire('pointerenter', { pointerType: 'mouse' });
  assert.equal(control.getAttribute('aria-expanded'), 'true');
  control.fire('pointerleave', { pointerType: 'mouse' });
  assert.equal(control.getAttribute('aria-expanded'), 'false');
  control.fire('click');
  control.fire('keydown', { key: 'Escape' });
  assert.equal(control.text['aria-hidden'], 'true');
  assert.equal(control.getAttribute('aria-describedby'), undefined);
});

test('a clue uses the selected membership and respects exclusions for overlapping answers', () => {
  const category = { category: 'Mixed Categories', categories: ['Indian Cinema', 'Kannada Cinema'],
    excludedCategories: ['Indian Cinema'] };
  const clue = clueFor('Kantara', category, 'both');
  assert.equal(clue.category, 'Kannada Cinema');
  assert(clue.riddle.includes('forest officer'));
});
