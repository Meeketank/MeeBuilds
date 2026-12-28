import './style.css'
import type { User } from 'firebase/auth'
import type { DocumentData } from 'firebase/firestore'
import { APPS, appById } from './apps'
import { logoSvg } from './logo'
import { esc, isAdmin, isBannedProfile, linkCheck, nameProblem } from './lib'
import * as cloud from './cloud'

// ── splash ──────────────────────────────────────────────────────────────────────────────────────
const splash = document.getElementById('splash')!
document.getElementById('sp-mark')!.innerHTML = logoSvg('big')
const splashStart = performance.now()
const hideSplash = () => { const wait = Math.max(0, 1700 - (performance.now() - splashStart)); setTimeout(() => { splash.classList.add('out'); setTimeout(() => splash.remove(), 700) }, wait) }

// ── state ───────────────────────────────────────────────────────────────────────────────────────
// follow the device's light or dark setting until the person picks one with the sun/moon button
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => { try { if (localStorage.getItem('mb-theme')) return } catch { /* private mode */ } document.documentElement.dataset.theme = e.matches ? 'dark' : 'light'; render() })

let user: User | null = null, ready = false
let profile: DocumentData | null = null
let forms: cloud.FormRow[] | null = null, formsErr = ''
let sites: cloud.SiteRow[] = []
let links: cloud.LinkRow[] = [], linksErr = ''
let editing: string | null = null
let drawer = false, banner = '', first = true
let stops: Array<() => void> = []
let drive: cloud.DriveRow[] | null = null, driveNote = ''
const root = document.getElementById('root')!

const name = () => (profile?.displayName as string | undefined)?.trim() || user?.displayName || user?.email?.split('@')[0] || 'friend'
const admin = () => isAdmin(profile)
const theme = () => document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
const sun = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/></svg>'
const moon = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2z"/></svg>'
const ago = (iso: string) => { const d = Date.parse(iso); if (!d) return ''; const m = Math.round((Date.now() - d) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago` }

// ── views ───────────────────────────────────────────────────────────────────────────────────────
function header() {
  const who = user
    ? `<button class="chip" data-act="account" aria-label="Your account">${user.photoURL ? `<img src="${esc(user.photoURL)}" alt="" referrerpolicy="no-referrer">` : `<span class="av">${esc(name()[0]!.toUpperCase())}</span>`}<span class="nm">${esc(name().split(' ')[0])}</span></button>`
    : `<button class="btn gold" data-act="signin">Sign in</button>`
  return `<header class="top"><a class="brand" href="/">${logoSvg('sm')}<span>Mee<b>Builds</b></span></a>
  <nav><a href="#apps">Applications</a><a href="#projects">Projects</a>${admin() ? '<a href="#short">Short links</a>' : ''}</nav>
  <div class="tools"><button class="icon" data-act="theme" aria-label="Switch light or dark">${theme() === 'dark' ? sun : moon}</button>${who}</div></header>`
}

function hero() {
  const blocks = Array.from({ length: 7 }, (_, i) => `<i class="fb fb${i}"></i>`).join('')
  if (!user) return `<section class="hero"><div class="floaters">${blocks}</div><div class="hero-in">
    <p class="eyebrow">One account. ${APPS.length} applications.</p>
    <h1>Everything you build,<br><em>in one place.</em></h1>
    <p class="lead">Sign in once to see your forms, websites and projects from every MeeBuilds Application. Press Edit and you land inside the right one, already signed in.</p>
    <div class="cta"><button class="btn gold lg" data-act="signin">Continue with Google</button><a class="btn ghost lg" href="#apps">See the applications</a></div></div></section>`
  const count = (forms?.length ?? 0) + sites.length
  return `<section class="hero small"><div class="floaters">${blocks}</div><div class="hero-in">
    <p class="eyebrow">Welcome back</p><h1>Hello, <em>${esc(name().split(' ')[0])}</em>.</h1>
    <p class="lead">${count ? `You have ${count} project${count === 1 ? '' : 's'} saved in MeeBuilds.` : 'Pick an application below to start something new.'}</p></div></section>`
}

function apps() {
  return `<section id="apps" class="sec"><div class="sec-h"><h2>The applications</h2><p>Each one is free and works in your browser.</p></div><div class="grid">${APPS.map((a, i) => `
  <article class="card ${first ? 'rv' : 'in'}" style="--c1:${a.c1};--c2:${a.c2};--d:${i * 70}ms">
    <div class="art"><svg viewBox="0 0 110 90" aria-hidden="true">${a.art}</svg><span class="shine"></span></div>
    <div class="body"><h3>${a.name}</h3><p class="tag">${a.tag}</p><p>${a.blurb}</p>
    <button class="btn solid" data-open="${a.id}">Open ${a.name}</button></div></article>`).join('')}</div></section>`
}

function formsHtml() {
  return formsErr ? `<p class="note err">${esc(formsErr)}</p>` : forms === null ? '<p class="note">Loading your forms…</p>' : forms.length
    ? `<ul class="rows">${forms.map((f) => `<li><div><b>${esc(f.title)}</b><small>${esc(f.status.toLowerCase())} · ${f.responses} response${f.responses === 1 ? '' : 's'} · ${esc(ago(f.updatedAt))}</small></div><button class="btn mini" data-open="meeforms" data-path="/editor/${esc(f.id)}">Edit</button></li>`).join('')}</ul>`
    : '<p class="note">No forms yet.</p>'
}

function projects() {
  if (!user) return `<section id="projects" class="sec"><div class="sec-h"><h2>Your projects</h2><p>Sign in to see everything you have made.</p></div><div class="empty"><div class="ill">${logoSvg('sm')}</div><p>Your forms and websites appear here once you sign in.</p><button class="btn gold" data-act="signin">Sign in</button></div></section>`
  const sitesHtml = sites.length
    ? `<ul class="rows">${sites.map((s) => `<li><div><b>${esc(s.name)}.meeket.in</b><small>Published website</small></div><span class="pair"><a class="btn mini ghost" href="https://${esc(s.name)}.meeket.in" target="_blank" rel="noopener">View</a><button class="btn mini" data-open="meesite">Edit</button></span></li>`).join('')}</ul>`
    : '<p class="note">No published websites yet.</p>'
  const driveHtml = driveNote && !(drive && drive.length) ? `<p class="note">${esc(driveNote)}</p>` : drive === null ? '<p class="note">Looking in your Google Drive…</p>' : drive.length
    ? `<ul class="rows">${drive.map((f) => `<li><div><b>${esc(f.name)}</b><small>${esc(appById(f.app).name)} · ${esc(ago(f.modified))}</small></div><button class="btn mini ghost" data-open="${f.app}"${f.app === 'meeslide' ? ` data-path="/?open=${esc(f.id)}"` : ''}>Open</button></li>`).join('')}</ul>${driveNote ? `<p class="note">${esc(driveNote)}</p>` : ''}`
    : '<p class="note">Nothing saved to Drive yet. Presentations, photos, diagrams and home designs you save appear here by themselves.</p>'
  const device = APPS.filter((a) => !['meeforms', 'meesite'].includes(a.id)).map((a) => `<li><div><b>${a.name}</b><small>${esc(a.device)}</small></div><button class="btn mini ghost" data-open="${a.id}">Open</button></li>`).join('')
  return `<section id="projects" class="sec"><div class="sec-h"><h2>Your projects</h2><p>What each application keeps for you.</p></div>
  <div class="cols"><div class="panel"><h3><i style="background:${appById('meeforms').c1}"></i>MeeForms</h3><div id="formsbox">${formsHtml()}</div></div>
  <div class="panel"><h3><i style="background:${appById('meesite').c1}"></i>MeeSite</h3>${sitesHtml}</div>
  <div class="panel wide"><h3><i style="background:var(--gold)"></i>Saved in your Google Drive</h3>${driveHtml}</div>
  <div class="panel wide"><h3><i style="background:var(--gold)"></i>Kept on your device</h3><p class="note">These applications keep your work on your own device or in your Google Drive, so it cannot be listed here. Open one to continue.</p><ul class="rows">${device}</ul></div></div></section>`
}

function short() {
  if (!admin()) return ''
  const e = editing ? links.find((l) => l.name === editing) : null
  return `<section id="short" class="sec"><div class="sec-h"><h2>Short links</h2><p>Make <b>name.meeket.in</b> open any web address. Only admins see this.</p></div>
  <form class="panel linkform" data-form="link"><label>Name<span class="addr"><input name="n" placeholder="drive" value="${esc(e?.name ?? '')}" ${e ? 'readonly' : ''} autocomplete="off" maxlength="30"><em>.meeket.in</em></span></label>
  <label>Goes to<input name="u" placeholder="https://drive.google.com/…" value="${esc(e?.url ?? '')}" autocomplete="off"></label>
  <div class="row"><button class="btn gold" type="submit">${e ? 'Update link' : 'Create link'}</button>${e ? '<button class="btn ghost" type="button" data-act="cancel-edit">Cancel</button>' : ''}</div><p class="msg" id="linkmsg"></p></form>
  ${linksErr ? `<p class="note err">${esc(linksErr)}</p>` : links.length ? `<ul class="rows panel">${links.map((l) => `<li><div><b>${esc(l.name)}.meeket.in</b><small class="url">${esc(l.url)}</small></div><span class="pair"><button class="btn mini ghost" data-copy="https://${esc(l.name)}.meeket.in">Copy</button><button class="btn mini ghost" data-edit="${esc(l.name)}">Edit</button><button class="btn mini danger" data-del="${esc(l.name)}">Delete</button></span></li>`).join('')}</ul>` : '<p class="note">No short links yet.</p>'}</section>`
}

function footer() {
  return `<footer class="foot"><div>${logoSvg('sm')}<b>MeeBuilds</b><span>Made by Meeket Tank</span></div><nav aria-label="MeeBuilds applications">${APPS.map((a) => `<a href="${a.url}/" rel="noopener">${a.name}</a>`).join('')}</nav><nav><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="mailto:meebuilds@meeket.in">meebuilds@meeket.in</a><a href="https://meeket.in" rel="noopener">meeket.in</a></nav></footer>`
}

function account() {
  if (!drawer || !user) return ''
  const p = profile ?? {}
  return `<div class="scrim" data-act="close"></div><aside class="drawer" role="dialog" aria-label="Your account"><button class="icon x" data-act="close" aria-label="Close">×</button>
  <div class="who">${user.photoURL ? `<img src="${esc(user.photoURL)}" alt="" referrerpolicy="no-referrer">` : `<span class="av big">${esc(name()[0]!.toUpperCase())}</span>`}<div><h3>${esc(name())}</h3><small>${esc(user.email)}</small>${admin() ? '<span class="badge">Admin</span>' : ''}</div></div>
  <form data-form="profile"><label>Name<input name="displayName" value="${esc(p.displayName ?? name())}" maxlength="100" required></label><label>Phone<input name="phone" value="${esc(p.phone ?? '')}" maxlength="30" inputmode="tel" placeholder="+91 98765 43210"></label><label>Organisation<input name="organization" value="${esc(p.organization ?? '')}" maxlength="100"></label><label>Role<input name="jobTitle" value="${esc(p.jobTitle ?? '')}" maxlength="100"></label>
  <p class="hint">One profile for every MeeBuilds Application. Changing it here changes it in all of them.</p><button class="btn gold" type="submit">Save details</button><p class="msg" id="profmsg"></p></form>
  <div class="danger-zone"><button class="btn ghost" data-act="signout">Sign out</button><details><summary>Delete account</summary><p class="hint">This removes your MeeBuilds profile and what the applications keep for you. Files in your own Drive stay. Type your email to confirm.</p><input id="delmail" placeholder="${esc(user.email)}" autocomplete="off"><button class="btn danger" data-act="delete">Delete everything</button><p class="msg" id="delmsg"></p></details></div></aside>`
}

function render() {
  const y = scrollY
  // a live update must not wipe what the person is typing: keep edited fields and the focused one
  const typed = Array.from(root.querySelectorAll<HTMLInputElement>('input[name],#delmail')).filter((i) => i.value !== i.defaultValue).map((i) => [i.name || i.id, i.value] as const)
  const fk = (document.activeElement as HTMLInputElement | null)?.name || (document.activeElement as HTMLElement | null)?.id
  const sel = document.activeElement instanceof HTMLInputElement ? [document.activeElement.selectionStart, document.activeElement.selectionEnd] as const : null
  root.innerHTML = `${banner ? `<div class="ban">${esc(banner)}</div>` : ''}${header()}<main>${hero()}${apps()}${projects()}${short()}</main>${footer()}${account()}<div id="toast" role="status"></div>`
  scrollTo(0, y)
  for (const [k, v] of typed) { const el = root.querySelector<HTMLInputElement>(`input[name="${k}"],input#${k}`); if (el) el.value = v }
  if (fk) { const el = root.querySelector<HTMLInputElement>(`input[name="${fk}"],input#${fk}`); if (el) { el.focus(); if (sel?.[0] != null) el.setSelectionRange(sel[0], sel[1]) } }
  if (drawer && !fk) root.querySelector<HTMLElement>('.drawer .x')?.focus()
  if (first) { first = false; reveal() }
}
function reveal() {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { threshold: 0.12 })
  root.querySelectorAll('.rv').forEach((el) => io.observe(el))
}
function toast(t: string) { const el = document.getElementById('toast'); if (!el) return; el.textContent = t; el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 3200) }

// ── actions ─────────────────────────────────────────────────────────────────────────────────────
async function open(id: string, path = '', btn?: HTMLElement) {
  const a = appById(id); let url = a.url + path
  const old = btn?.textContent
  if (btn) { btn.textContent = 'Opening…'; (btn as HTMLButtonElement).disabled = true }
  if (user) { try { url += `#mgtoken=${await cloud.handoffToken(user, a.url)}` } catch { toast('Opening without the automatic sign-in. You may need to sign in there.') } }
  location.href = url
  setTimeout(() => { if (btn) { btn.textContent = old ?? 'Open'; (btn as HTMLButtonElement).disabled = false } }, 4000)
}

root.addEventListener('click', async (ev) => {
  const t = (ev.target as HTMLElement).closest<HTMLElement>('[data-act],[data-open],[data-copy],[data-edit],[data-del]'); if (!t) return
  const d = t.dataset
  if (d.open) return void open(d.open, d.path ?? '', t)
  if (d.copy) { try { await navigator.clipboard.writeText(d.copy); toast('Copied.') } catch { toast(d.copy) } return }
  if (d.edit) { editing = d.edit; render(); document.getElementById('short')?.scrollIntoView({ behavior: 'smooth' }); return }
  if (d.del) { if (confirm(`Delete ${d.del}.meeket.in?`)) { try { await cloud.removeLink(d.del); toast('Deleted.') } catch { toast('Could not delete. Try again.') } } return }
  switch (d.act) {
    case 'theme': { const n = theme() === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = n; try { localStorage.setItem('mb-theme', n) } catch { /* private mode */ } render(); break }
    case 'signin': try { await cloud.signIn() } catch (e) { const c = (e as { code?: string }).code; if (c !== 'auth/popup-closed-by-user' && c !== 'auth/cancelled-popup-request') toast(c === 'auth/unauthorized-domain' ? 'This address is not allowed for sign-in yet (add it in Firebase, Authorized domains).' : 'Sign-in failed. Try again.') } break
    case 'account': drawer = true; render(); break
    case 'close': drawer = false; render(); break
    case 'signout': drawer = false; await cloud.logOut(); break
    case 'cancel-edit': editing = null; render(); break
    case 'delete': {
      const m = document.getElementById('delmsg')!, v = (document.getElementById('delmail') as HTMLInputElement).value.trim()
      if (!user || v.toLowerCase() !== (user.email ?? '').toLowerCase()) { m.textContent = 'Type your email exactly to confirm.'; break }
      m.textContent = 'Deleting…'
      try { await cloud.deleteAccount(user, v); drawer = false; banner = ''; toast('Your account was deleted.') } catch (e) { m.textContent = (e as Error).message || 'Could not delete. Try again.' }
      break
    }
  }
})

root.addEventListener('submit', async (ev) => {
  ev.preventDefault(); const f = ev.target as HTMLFormElement, k = f.dataset.form, fd = new FormData(f), g = (n: string) => String(fd.get(n) ?? '').trim()
  if (!user) return
  if (k === 'profile') {
    const m = document.getElementById('profmsg')!, phone = g('phone')
    if (!/^[+0-9 ()\-.]*$/.test(phone)) { m.textContent = 'Use digits only for the phone number.'; return }
    try { await cloud.saveProfile(user, { displayName: g('displayName'), phone, organization: g('organization'), jobTitle: g('jobTitle') }); m.textContent = 'Saved. Your other applications show these details too.' } catch { m.textContent = 'Could not save. Try again.' }
  }
  if (k === 'link' && admin()) {
    const m = document.getElementById('linkmsg')!, n = g('n').toLowerCase(), c = linkCheck(g('u'))
    const bad = editing ? null : nameProblem(n)
    if (bad) { m.textContent = bad; return }
    if ('error' in c) { m.textContent = c.error; return }
    if (!editing && links.some((l) => l.name === n)) { m.textContent = 'That name is already a short link. Edit it below instead.'; return }
    try { await cloud.saveLink(user.uid, n, c.url, !editing); editing = null; toast(`${n}.meeket.in is ready.`) } catch { m.textContent = 'Not saved. That name may belong to a website, or the rules are not published yet.' }
  }
})

addEventListener('keydown', (e) => {
  if (!drawer) return
  if (e.key === 'Escape') { drawer = false; render(); return }
  if (e.key !== 'Tab') return
  // keep Tab inside the open account drawer
  const f = Array.from(root.querySelectorAll<HTMLElement>('.drawer button, .drawer input, .drawer summary')).filter((x) => !x.hasAttribute('disabled') && x.offsetParent), a = document.activeElement
  if (!f.length) return
  if (e.shiftKey && a === f[0]) { e.preventDefault(); f[f.length - 1]!.focus() } else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0]!.focus() }
})

// tilt the cards toward the pointer
root.addEventListener('pointermove', (e) => {
  const c = (e.target as HTMLElement).closest<HTMLElement>('.card'); if (!c || e.pointerType !== 'mouse') return
  const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5
  c.style.setProperty('--rx', `${(-y * 7).toFixed(2)}deg`); c.style.setProperty('--ry', `${(x * 9).toFixed(2)}deg`)
})
root.addEventListener('pointerout', (e) => { const c = (e.target as HTMLElement).closest<HTMLElement>('.card'); if (c) { c.style.removeProperty('--rx'); c.style.removeProperty('--ry') } })

// ── data ────────────────────────────────────────────────────────────────────────────────────────
const stopAll = () => { stops.forEach((s) => s()); stops = []; profile = null; forms = null; formsErr = ''; sites = []; links = []; linksErr = ''; drive = null; driveNote = '' }
let adminOn = false
/** A universal link, meebuilds.meeket.in/open?app=meepic&id=<Drive file id>: sign in here once, then land in that app with the project open. */
let want = (() => { const q = new URLSearchParams(location.search), app = q.get('app') ?? '', id = q.get('id') ?? ''; return location.pathname === '/open' && APPS.some((a) => a.id === app) && /^[\w-]{10,}$/.test(id) ? { app, id } : null })()
/** Forms and Drive files are read again every 20 s while the tab is open, and at once when the tab returns or the network does. */
function keepFresh(u: User) {
  let busy = false, fails = 0
  const pull = async () => {
    if (busy || document.hidden) return
    busy = true
    try {
      const [f, d] = await Promise.allSettled([cloud.myForms(u), cloud.driveFiles(u)])
      let changed = false
      // a failed forms call is retried quietly; the error only shows after three misses in a row
      if (f.status === 'fulfilled') { fails = 0; if (JSON.stringify(f.value) !== JSON.stringify(forms) || formsErr) { forms = f.value; formsErr = ''; changed = true } }
      else if (++fails < 3) setTimeout(pull, 1500 * fails)
      else if (forms === null || !formsErr) { forms = forms ?? []; formsErr = `Could not load your forms: ${f.reason?.message ?? 'try again'}`; changed = true }
      if (d.status === 'fulfilled') { if (JSON.stringify(d.value) !== JSON.stringify(drive) || driveNote) { drive = d.value; driveNote = ''; changed = true } }
      else { const n = d.reason instanceof cloud.NeedsDriveLink ? 'Link Google Drive once in any MeeBuilds Application and your saved files will show here.' : 'Could not read your Google Drive files just now. Trying again.'; if (n !== driveNote) { driveNote = n; if (drive === null) drive = []; changed = true } }
      if (changed) render()
    } finally { busy = false }
  }
  void pull()
  const t = setInterval(pull, 20000)
  const wake = () => { void pull() }
  addEventListener('online', wake); addEventListener('focus', wake); document.addEventListener('visibilitychange', wake)
  return () => { clearInterval(t); removeEventListener('online', wake); removeEventListener('focus', wake); document.removeEventListener('visibilitychange', wake) }
}
cloud.watchAuth((u) => {
  stopAll(); user = u; adminOn = false
  if (u) {
    stops.push(cloud.watchProfile(u.uid, (p) => {
      if (isBannedProfile(p)) { banner = 'Your account has been banned from MeeBuilds due to a violation.'; void cloud.logOut(); return }
      profile = p; if (isAdmin(p) && !adminOn) { adminOn = true; stops.push(cloud.watchLinks((l) => { links = l; linksErr = ''; render() }, (m) => { linksErr = m; render() })) }
      render()
    }))
    stops.push(cloud.watchSites(u.uid, (s) => { sites = s; render() }))
    stops.push(keepFresh(u))
  }
  if (!ready) { ready = true; hideSplash() }
  render()
  if (u && want) { const w = want; want = null; history.replaceState(null, '', '/'); void open(w.app, `/?open=${encodeURIComponent(w.id)}`) }
})
render()
// if Firebase never answers, do not hold the splash forever
setTimeout(() => { if (!ready) { ready = true; hideSplash() } }, 6000)
