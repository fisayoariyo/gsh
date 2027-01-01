import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:net';

test('production page and signup endpoints', async () => {
  const dir = await mkdtemp(join(tmpdir(),'motion-test-'));
  const probe = createServer();
  await new Promise(resolve => probe.listen(0,'127.0.0.1',resolve));
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  const child = spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:String(port),MOTION_DB:join(dir,'test.sqlite')},stdio:['ignore','pipe','pipe']});
  try {
    await new Promise((resolve,reject) => {child.stdout.once('data',resolve);child.once('error',reject);child.once('exit',code => reject(new Error('Server exited '+code)));});
    const base = 'http://127.0.0.1:'+port;
    assert.equal((await fetch(base)).status,200);
    assert.equal((await fetch(base+'/founding')).status,200);
    assert.equal((await fetch(base+'/founding/')).status,200);
    assert.equal(typeof (await (await fetch(base+'/api/community')).json()).prompt,'string');
    const post = (path,data) => fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
    assert.equal((await post('/api/join',{name:'Test',email:'test@example.com',country:'Test',role:'member',consent:true})).status,200);
    assert.equal((await post('/api/answers',{name:'Test',answer:'Learn a skill',consent:true})).status,200);
    assert.deepEqual((await (await fetch(base+'/api/community')).json()).posts,[]);
    assert.equal((await post('/api/join',{})).status,400);
  } finally {
    child.kill();
    await new Promise(resolve => child.exitCode !== null ? resolve() : child.once('exit',resolve));
    await rm(dir,{recursive:true,force:true});
  }
});
