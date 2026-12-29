import {testGuard} from './guard-test.mjs'
import {spawn} from 'node:child_process'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {generateKeyPairSync,randomBytes} from 'node:crypto'
import {once} from 'node:events'
import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
const dir=mkdtempSync(join(tmpdir(),'town-test-'))
const origin='http://127.0.0.1:28327'
const db=join(dir,'test.db')
writeFileSync(join(dir,'sign.key'),generateKeyPairSync('ed25519').privateKey.export({type:'pkcs8',format:'pem'}))
writeFileSync(join(dir,'setup.sha256'),randomBytes(32).toString('hex'))
const child=spawn(process.execPath,['deploy/server.cjs'],{stdio:['ignore','pipe','inherit'],env:{...process.env,PORT:'28327',ADMIN_PORT:'28328',ORIGIN:origin,DB_FILE:db,MUSIC_DIR:dir,CREDENTIALS_DIRECTORY:dir}})
const done=once(child,'exit')
try {
 await Promise.race([once(child.stdout,'data',{signal:AbortSignal.timeout(8000)}),done.then(()=>{throw Error('Server exited')})])
 assert.equal((await (await fetch(origin+'/health')).json()).ok,true)
 assert.equal((await fetch('http://127.0.0.1:28328/')).status,200)
 const sql=new DatabaseSync(db,{readOnly:true})
 const count=sql.prepare('SELECT count(*) AS n FROM migrations').get().n
 try{await testGuard(origin,sql)}finally{sql.close()}
 assert.equal(count,6)
 console.log('Health, admin UI and migrations OK')
} finally {
 child.kill()
 await done
 rmSync(dir,{recursive:true,force:true})
}
