import {test} from 'node:test';
import assert from 'node:assert/strict';
import {activitySummary,dateKey} from '../src/utils/activity.js';
test('activity counts solved and revision records only, uses actual submitted date',()=>{const now=new Date(2026,11,14,12);const s=activitySummary([{status:'Solved',submittedAt:new Date(2026,11,14,8).getTime()},{status:'Revision',createdAt:new Date(2026,11,13,12)},{status:'Pending',createdAt:now},{status:'Solved',createdAt:new Date(2026,11,15)}],now);assert.equal(s.today,1);assert.equal(s.current,2);assert.equal(s.longest,2);assert.equal(s.weeklyTotal,2);});
test('yesterday streak remains active until today ends',()=>{const now=new Date(2026,11,14);assert.equal(activitySummary([{status:'Solved',createdAt:new Date(2026,11,13)}],now).current,1);assert.equal(dateKey(now),'2026-12-14');});
test('empty data has zero streak',()=>assert.equal(activitySummary([],new Date()).current,0));

test('weekly comparisons align weekdays and ignore older entries', () => {
  const dates = [1, 2, 8, 8, 9, 15];
  const summary = activitySummary(dates.map(day => ({
    status: 'Solved', createdAt: new Date(2026, 0, day)
  })), new Date(2026, 0, 15));
  assert.equal(summary.previousTotal, 3);
  assert.equal(summary.weeklyTotal, 2);
  assert.equal(summary.week[0].previous, 1);
  assert.equal(summary.week[6].previous, 2);
});
