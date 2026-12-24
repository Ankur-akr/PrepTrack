import test from 'node:test';
import assert from 'node:assert/strict';
import { intervalDays, reviewQueue, reviewUpdate } from '../src/utils/revisions.js';

const today = new Date(2026, 2, 9, 12);
const p = { status: 'Revision', revisionCount: 0 };
test('legacy reviews are due today, only Revision is included, oldest first', () => {
  const lastRevised = { toDate: () => new Date(2026, 2, 7, 23) };
  const entries = [3, 2, 1].map(reviewDays => ({ ...p, lastRevised, reviewDays }));
  const rows = reviewQueue([...entries, p, {status:'Solved'}, {status:'Pending'}], today);
  assert.deepEqual(rows.map(r => r.group), ['Overdue', 'Today', 'Today', 'Upcoming']);
  assert.equal(rows[1].due.getHours(), 0);
});
test('ratings grow, cap and reset intervals', () => {
  assert.deepEqual(['Again','Good','Easy'].map(r => intervalDays(0,r)), [1,3,7]);
  assert.equal(intervalDays(7,'Good'), 14);
  assert.equal(intervalDays(7,'Easy'), 21);
  assert.equal(intervalDays(80,'Easy'), 90);
  assert.equal(intervalDays(90,'Again'), 1);
  assert.throws(() => intervalDays(0,'unknown'));
});
test('review moves to upcoming, blocks duplicate submissions and can finish', () => {
  const next = {...p, ...reviewUpdate(p, 0, 'Good', today)};
  assert.equal(next.confidence, 'Good');
  assert.equal(reviewQueue([next], today)[0].group, 'Upcoming');
  assert.equal(reviewQueue([next], new Date(2026,2,12))[0].group, 'Today');
  assert.throws(() => reviewUpdate(next, 0, 'Easy', today));
  const done = {...next, ...reviewUpdate(next, 1, 'Done', today)};
  assert.equal(done.revisionCount, 2);
  assert.deepEqual(reviewQueue([done], today), []);
  assert.throws(() => reviewUpdate(done, 2, 'Again', today));
});

test('missing counts start at zero without allowing stale replays', () => {
  const old = { status: 'Revision' };
  const first = reviewUpdate(old, undefined, 'Again', today);
  assert.equal(first.revisionCount, 1);
  assert.throws(() => reviewUpdate({...old, ...first}, undefined, 'Again', today));
  assert.throws(() => reviewUpdate(p, 1, 'Done', today));
});
