const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');
let server, url;
before(async () => { await new Promise(resolve => { server = app.listen(0, '127.0.0.1', resolve); }); url = 'http://127.0.0.1:' + server.address().port; });
after(async () => { await new Promise(resolve => server.close(resolve)); });
test('health endpoint is public', async () => { const r = await fetch(url + '/health'); assert.equal(r.status, 200); assert.deepEqual(await r.json(), { ok: true }); });
test('sync requires authentication', async () => { const r = await fetch(url + '/api/leetcode', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({operation:'recentAcSubmissions',variables:{username:'test',limit:15}})}); assert.equal(r.status,401); });
test('malformed token is rejected', async () => { process.env.FIREBASE_PROJECT_ID='test-project'; const r=await fetch(url+'/api/leetcode',{method:'POST',headers:{Authorization:'Bearer invalid','Content-Type':'application/json'},body:'{}'}); assert.equal(r.status,401); });
