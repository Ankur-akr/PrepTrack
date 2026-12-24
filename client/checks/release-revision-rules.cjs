// One-time migration. Never overwrite custom rules or change project permissions.
const {createHash} = require('node:crypto');
const {readFileSync} = require('node:fs');
const {initializeApp, cert} = require('firebase-admin/app');
const {getSecurityRules} = require('firebase-admin/security-rules');

const previous = '86638e0e38bce0c7252aa2c2bd307157870ea189156e30bc6115b6f6f7b24857';
const target = '82ee35bda063039bfa744dfc28a557fb46edf44980e34c4328075f5ad656a335';
function digest(source) {
  return createHash('sha256').update(source.replaceAll('\r\n','\n').trimEnd() + '\n').digest('hex');
}

async function release() {
  const source = readFileSync('client/firestore.rules', 'utf8');
  if (digest(source) !== target) throw new Error('Unexpected candidate');
  const key = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
  if (key.project_id !== 'preptrack-c7d42') throw new Error('Unexpected project');
  const rules = getSecurityRules(initializeApp({credential:cert(key), projectId:key.project_id}));
  async function active() {
    const {source: files} = await rules.getFirestoreRuleset();
    if (files.length !== 1) throw new Error('Custom ruleset');
    return digest(files[0].content);
  }
  const live = await active();
  if (live === target) return console.log('Revision rules are already live.');
  if (live !== previous) {
    console.error('Live rules differ from the reviewed baseline. No changes made.');
    process.exitCode = 1;
    return;
  }
  console.log('Confirmed previous rules require full document validation on review.');
  await rules.releaseFirestoreRulesetFromSource(source);
  if (await active() !== target) throw new Error('Readback mismatch');
  console.log('Verified live rules for legacy reviews after release.');
}
release().catch(error => {
  console.error('Cannot verify revision rules:', error.code || 'configuration or readback error');
  process.exitCode = 1;
});
