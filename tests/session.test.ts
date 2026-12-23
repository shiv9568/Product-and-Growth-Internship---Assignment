import test from 'node:test'
import assert from 'node:assert/strict'
import {session} from '../server/src/auth/session.ts'
const secret='x'.repeat(32),pass='fictional-demo-only'
const a=session(secret,'one',pass)
test('password required',()=>{assert(a.authenticate(pass));assert(!a.authenticate(''));assert(!a.authenticate(undefined))})
test('expiry enforced',()=>{const t=a.issue();assert(a.valid(t));assert(!a.valid(t,Date.now()+28800000))})
test('workspace isolation and tampering',()=>{const t=a.issue();assert(!session(secret,'two',pass).valid(t));assert(!a.valid(t+'0'));assert(!a.valid())})
