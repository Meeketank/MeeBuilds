import test from 'node:test'
import assert from 'node:assert/strict'
import { nameProblem, linkCheck, isBannedProfile, isAdmin, esc } from '../src/lib.ts'

test('short-link names', () => {
  assert.equal(nameProblem('drive'), null)
  assert.match(nameProblem('a')!, /least 2/)
  assert.match(nameProblem('Drive')!, /small letters/)
  assert.match(nameProblem('meebi')!, /reserved/)
  assert.match(nameProblem('a--b')!, /two hyphens/)
})
test('links', () => {
  assert.deepEqual(linkCheck('example.com/x'), { url: 'https://example.com/x' })
  assert.ok('error' in linkCheck('javascript:alert(1)'))
  assert.ok('error' in linkCheck('not a url'))
})
test('ban and admin tests', () => {
  assert.equal(isBannedProfile({ banned: true }), true)
  assert.equal(isBannedProfile({ phone: '+91 00000' }), true)
  assert.equal(isBannedProfile({ displayName: 'Asha' }), false)
  assert.equal(isAdmin({ typeowned: 'Admin' }), true)
  assert.equal(isAdmin({ typeowned: 'user' }), false)
  assert.equal(esc('<a href="x">'), '&lt;a href=&quot;x&quot;&gt;')
})
test('links reject non-web schemes and keep http(s) only', () => {
  for (const bad of ['data:text/html,<script>1</script>', 'JaVaScRiPt:alert(1)', 'vbscript:x', 'file:///etc/passwd', 'ftp://x.com', ' javascript:alert(1)'])
    assert.ok('error' in linkCheck(bad), bad)
  assert.deepEqual(linkCheck('http://a.com/b c'), { url: 'http://a.com/b%20c' })
})
