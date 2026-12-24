import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';

if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Run with the Firestore emulator');
const env = await initializeTestEnvironment({
  projectId: 'demo-preptrack',
  firestore: { rules: readFileSync('firestore.rules', 'utf8') },
});
try {
  const owner = env.authenticatedContext('owner').firestore();
  // Load the real transaction functions with an emulator-only client.
  globalThis.testDb = owner;
  const hooks = registerHooks({
    resolve(specifier, context, next) {
      if (specifier === './config' && context.parentURL.endsWith('/firebase/services.js')) {
        return {shortCircuit:true, url:'data:text/javascript,export const db=globalThis.testDb'};
      }
      return next(specifier, context);
    },
  });
  const {addProblem, markRevision, updateProblemStatus, getUserProblems} = await import('../src/firebase/services.js');
  hooks.deregister();
  const item = await addProblem('owner', {
    title:'Valid Sudoku', topic:'Array', platform:'LeetCode', difficulty:'Medium', status:'Revision', url:'',
  });
  const path = 'users/owner/problems/' + item.id;
  const ref = doc(owner, path);
  const read = async () => ({id:item.id, ...(await getDoc(ref)).data()});
  assert.equal(item.revisionCount, 0);
  await markRevision('owner', item, 'Good');
  assert.equal((await read()).reviewDays, 3);
  await assert.rejects(markRevision('owner', item, 'Easy'), /changed/);
  await markRevision('owner', await read(), 'Again');
  assert.equal((await read()).reviewDays, 1);
  await markRevision('owner', await read(), 'Easy');
  assert.equal((await read()).reviewDays, 7);
  await assertFails(updateDoc(ref, {reviewDays:91}));
  await assertFails(updateDoc(ref, {confidence:'invalid'}));
  await assertFails(updateDoc(doc(env.authenticatedContext('other').firestore(), path), {revisionCount:99}));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), path)));
  await markRevision('owner', await read(), 'Done');
  const done = await read();
  assert.equal(done.status, 'Solved');
  assert.equal(done.revisionCount, 4);
  assert.equal(done.reviewDays, undefined);
  assert.equal(done.confidence, undefined);
  await updateProblemStatus('owner', item.id, {status:'Revision'});
  assert.equal((await read()).status, 'Revision');
  const legacyPath = 'users/owner/problems/imported';
  const legacy = doc(owner, legacyPath);
  const imported = {
    title: 'Valid Sudoku', status: 'Revision', platform: 'LeetCode',
    difficulty: 'Medium', topic: 'Array', revisionCount: 0,
    isFavourite: true, createdAt: new Date(), lastRevised: new Date(),
    url: 'https://leetcode.com/problems/valid-sudoku/', source: 'extension', legacyId: '36',
  };
  await env.withSecurityRulesDisabled(async ctx => {
    await setDoc(doc(ctx.firestore(), legacyPath), imported);
  });
  const original = { ...imported, id: 'imported' };
  const patch = {
    revisionCount: 1, lastRevised: serverTimestamp(), updatedAt: serverTimestamp(),
    reviewDays: 3, confidence: 'Good',
  };
  await assertFails(setDoc(doc(owner, 'users/owner/problems/new-invalid'), imported));
  await assertFails(updateDoc(legacy, {...patch, legacyId:'changed'}));
  await assertFails(updateDoc(legacy, {...patch, title:'changed'}));
  await assertFails(updateDoc(legacy, {...patch, revisionCount:5}));
  await assertFails(updateDoc(legacy, {...patch, confidence:'invalid'}));
  await assertFails(updateDoc(legacy, {...patch, reviewDays:91}));
  await assertFails(updateDoc(doc(env.authenticatedContext('other').firestore(), legacyPath), patch));
  await markRevision('owner', original, 'Good');
  const scheduled = (await getDoc(legacy)).data();
  assert.equal(scheduled.reviewDays, 3);
  assert.equal(scheduled.legacyId, '36');
  await markRevision('owner', {...scheduled, id:'imported'}, 'Done');
  assert.equal((await getDoc(legacy)).data().status, 'Solved');
  await updateProblemStatus('owner', 'imported', {status:'Revision'});
  const again = (await getDoc(legacy)).data();
  assert.equal(again.status, 'Revision');
  assert.equal(again.revisionCount, 2);
  assert.equal(again.source, 'extension');

  const partial = 'users/owner/problems/partial';
  await env.withSecurityRulesDisabled(async ctx => {
    await setDoc(doc(ctx.firestore(), partial), {
      id: 'outdated', title:'Partial record', createdAt:new Date(), status:'Revision',
    });
  });
  const row = (await getUserProblems('owner')).find(p => p.title === 'Partial record');
  assert.equal(row.id, 'partial');
  await markRevision('owner', row, 'Easy');
  const saved = (await getDoc(doc(owner, partial))).data();
  assert.equal(saved.revisionCount, 1);
  assert.equal(saved.reviewDays, 7);
  assert.equal(saved.id, 'outdated');
  console.log('Legacy enrollment, scheduling, completion, preservation and denial tests passed');
  console.log('Revision writes, readback, duplicate protection and ownership passed');
} finally {
  await env.cleanup();
}
