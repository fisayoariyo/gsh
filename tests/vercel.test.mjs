import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/[action].mjs';

function response() {
  return {statusCode:0, data:null, setHeader(){}, status(code){this.statusCode=code;return this;}, json(data){this.data=data;return this;}};
}
test('Vercel rejects signups without a configured database', async () => {
  const oldUrl = process.env.SUPABASE_URL;
  delete process.env.SUPABASE_URL;
  try {
    const res = response();
    await handler({query:{action:'join'},method:'POST',headers:{}},res);
    assert.equal(res.statusCode,503);
  } finally {
    if (oldUrl !== undefined) process.env.SUPABASE_URL = oldUrl;
  }
});
test('Vercel validates and stores signups through the server database API', async () => {
  const oldUrl = process.env.SUPABASE_URL, oldKey = process.env.SUPABASE_SERVICE_ROLE_KEY, originalFetch = globalThis.fetch;
  process.env.SUPABASE_URL = 'https://example.invalid';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-key';
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push([url,JSON.parse(options.body)]);
    return new Response(url.includes('/rpc/') ? 'true' : null,{status:url.includes('/rpc/') ? 200 : 204});
  };
  try {
    const res = response();
    await handler({query:{action:'join'},method:'POST',headers:{'content-type':'application/json'},socket:{remoteAddress:'127.0.0.1'},
      body:{name:'Test',email:'test@example.com',country:'Test',role:'member',consent:true}},res);
    assert.equal(res.statusCode,200);
    assert.equal(calls.length,2);
    assert.equal(calls[1][1].email,'test@example.com');
    assert.equal('consent' in calls[1][1],false);
  } finally {
    globalThis.fetch = originalFetch;
    if (oldUrl === undefined) delete process.env.SUPABASE_URL; else process.env.SUPABASE_URL = oldUrl;
    if (oldKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY; else process.env.SUPABASE_SERVICE_ROLE_KEY = oldKey;
  }
});
