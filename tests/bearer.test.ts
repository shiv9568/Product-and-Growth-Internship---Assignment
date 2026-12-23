import test from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {bearer} from '../server/src/auth/bearer.ts'
const token=randomBytes(32).toString('base64url')
test('reject weak configuration',()=>assert.throws(()=>bearer('short')))
test('valid header',()=>assert(bearer(token)('Bearer '+token)))
test('reject missing, wrong and malformed credentials',()=>{
 for(const v of [undefined,token,'Bearer '+token+'x','Bearer '+token.slice(1),'Basic '+token])assert(!bearer(token)(v))
})
