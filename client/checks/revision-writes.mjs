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
  const {addProblem, markRevision, updateProblemStatus} = await import('../src/firebase/services.js');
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
  await assert.rejects(markRevision('owner', original, 'Good'), {code: 'permission-denied'});
  await assert.rejects(markRevision('owner', original, 'Done'), {code: 'permission-denied'});
  console.log('Reproduced permission-denied for Good and Done on imported record');
  console.log('Revision writes, readback, duplicate protection and ownership passed');
} finally {
  await env.cleanup();
}
