// Pure helpers (tested in tests/lib.test.ts). No Firebase here.
export const RESERVED = new Set(['www', 'app', 'api', 'admin', 'administrator', 'root', 'mail', 'email', 'smtp', 'ftp', 'ns1', 'ns2', 'cdn', 'static', 'assets', 'blog', 'help', 'support', 'status', 'billing', 'login', 'signin', 'signup', 'auth', 'account', 'accounts', 'dashboard', 'dev', 'test', 'staging', 'demo', 'beta', 'docs', 'about', 'terms', 'privacy', 'security', 'abuse', 'official', 'meeket', 'meebuilds', 'meegroup', 'meesite', 'meebi', 'meeforms', 'meedoc', 'meedraw', 'meeslide', 'meeword', 'meepic', 'meecut', 'meevi', 'meeve', 'meepdf', 'meebg', 'meedwell', 'meeketank', 'meeket-in', 'google', 'whatsapp', 'instagram', 'facebook', 'paytm', 'phonepe', 'upi', 'bank', 'rbi', 'gov', 'sbi', 'hdfc', 'icici'])

/** A short-link name becomes name.meeket.in, so it follows the same rules as a MeeSite address. null = fine. */
export function nameProblem(n: string): string | null {
  if (n.length < 2) return 'Use at least 2 letters or numbers.'
  if (n.length > 30) return 'Use 30 characters or fewer.'
  if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])$/.test(n)) return 'Use only small letters, numbers and hyphens. Start and end with a letter or number.'
  if (n.includes('--')) return 'Do not use two hyphens in a row.'
  if (RESERVED.has(n)) return 'That name is reserved for MeeBuilds itself.'
  return null
}

/** The link must be a normal web address. Returns the cleaned address, or an error text. */
export function linkCheck(raw: string): { url: string } | { error: string } {
  const t = raw.trim()
  let u: URL
  try { u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(t) ? t : `https://${t}`) } catch { return { error: 'That does not look like a web address.' } }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return { error: 'Only http and https links work.' }
  if (u.href.length > 2000) return { error: 'That link is too long.' }
  return { url: u.href }
}

/** Same ban test as every MeeBuilds Application. */
export function isBannedProfile(p: { banned?: unknown; displayName?: unknown; phone?: unknown } | null | undefined): boolean {
  if (!p) return false
  if (p.banned === true) return true
  if (typeof p.displayName === 'string' && p.displayName.trim().toLowerCase() === 'banned') return true
  if (typeof p.phone === 'string') { const d = p.phone.trim().replace(/^\+\d{1,4}[\s-]+/, '').replace(/\D/g, ''); if (d.length >= 4 && /^0+$/.test(d)) return true }
  return false
}
export const isAdmin = (p: { typeowned?: unknown } | null | undefined) => typeof p?.typeowned === 'string' && p.typeowned.trim().toLowerCase() === 'admin'
export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
