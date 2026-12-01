import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  appRoleHomePath,
  canAccessRole,
  isAccountSuspended,
  isAppRole,
  isUnpersistedApiMutation,
} from './auth-policy.ts'

describe('server authorization policy helpers', () => {
  it('accepts only known application roles', () => {
    assert.equal(isAppRole('candidate'), true)
    assert.equal(isAppRole('interviewer'), true)
    assert.equal(isAppRole('admin'), true)
    assert.equal(isAppRole('owner'), false)
    assert.equal(isAppRole(undefined), false)
  })

  it('requires an explicitly allowed role', () => {
    assert.equal(canAccessRole('admin', ['admin']), true)
    assert.equal(canAccessRole('candidate', ['admin']), false)
    assert.equal(canAccessRole('interviewer', ['candidate', 'interviewer']), true)
  })

  it('routes each verified application role to its own workspace', () => {
    assert.equal(appRoleHomePath('candidate'), '/app/candidate')
    assert.equal(appRoleHomePath('interviewer'), '/app/interviewer')
    assert.equal(appRoleHomePath('admin'), '/staff')
  })

  it('blocks suspended accounts without treating unrelated status values as suspended', () => {
    assert.equal(isAccountSuspended('suspended'), true)
    assert.equal(isAccountSuspended('active'), false)
    assert.equal(isAccountSuspended('under_review'), false)
  })

  it('fails closed for write APIs backed only by process memory', () => {
    assert.equal(isUnpersistedApiMutation('POST', '/api/v1/bookings'), true)
    assert.equal(isUnpersistedApiMutation('PATCH', '/api/v1/payments/pay-1/verify'), true)
    assert.equal(isUnpersistedApiMutation('GET', '/api/v1/bookings/bk-1/checkout'), true)
    assert.equal(isUnpersistedApiMutation('PUT', '/api/v1/questions/saved'), false)
    assert.equal(isUnpersistedApiMutation('GET', '/api/v1/health'), false)
  })
})
