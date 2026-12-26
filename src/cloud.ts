// Firebase (project "meeket-in", shared by every MeeBuilds Application). The config is public by design.
import { initializeApp } from 'firebase/app'
import { GoogleAuthProvider, getAuth, onAuthStateChanged, reauthenticateWithPopup, signInWithPopup, signOut, type User } from 'firebase/auth'
import { collection, deleteDoc, doc, getFirestore, onSnapshot, orderBy, query, serverTimestamp, setDoc, where, type DocumentData } from 'firebase/firestore'

const app = initializeApp({
  apiKey: 'AIzaSyAYeRywXAaFFZSoK5vzqCne5L1n3x6U-E0', authDomain: 'meeket-in.firebaseapp.com', databaseURL: 'https://meeket-in-default-rtdb.firebaseio.com',
  projectId: 'meeket-in', storageBucket: 'meeket-in.firebasestorage.app', messagingSenderId: '308875272962', appId: '1:308875272962:web:a0114d8abcd6d6e684d81b',
})
export const auth = getAuth(app)
const db = getFirestore(app)
const API = 'https://meeforms.meeket.in/api/meegroup'

export const watchAuth = (cb: (u: User | null) => void) => onAuthStateChanged(auth, cb)
export async function signIn() {
  const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' })
  await signInWithPopup(auth, p)
}
export const logOut = () => signOut(auth)
/** Live copy of the shared profile users/{uid}. */
export const watchProfile = (uid: string, cb: (p: DocumentData | null) => void) => onSnapshot(doc(db, 'users', uid), (s) => cb(s.exists() ? s.data() : null), () => cb(null))
export const saveProfile = (u: User, d: { displayName: string; phone: string; organization: string; jobTitle: string }) =>
  setDoc(doc(db, 'users', u.uid), { ...d, phone: d.phone || null, organization: d.organization || null, jobTitle: d.jobTitle || null, email: u.email, updatedBy: 'meebuilds', updatedAt: serverTimestamp() }, { merge: true })

async function post<T>(path: string, body: object): Promise<T> {
  const r = await fetch(`${API}/${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  const j = await r.json().catch(() => ({})) as T & { error?: string }
  if (!r.ok) throw new Error(j.error || 'Something went wrong. Try again.')
  return j
}
export interface FormRow { id: string; title: string; status: string; updatedAt: string; responses: number }
export const myForms = async (u: User) => (await post<{ forms: FormRow[] }>('projects', { idToken: await u.getIdToken() })).forms
/** A one-use sign-in token so the other app opens with this person already signed in. */
export const handoffToken = async (u: User, target: string) => (await post<{ token: string }>('handoff', { idToken: await u.getIdToken(), target })).token

/** Asks the server to copy admin status (typeowned = admin on the MeeForms record) to users/{uid}. */
export const syncAdmin = async (u: User) => (await post<{ admin: boolean }>('admin-sync', { idToken: await u.getIdToken() })).admin

export interface SiteRow { name: string }
/** MeeSite addresses owned by this person (usernames/{name}.uid == uid). */
export const watchSites = (uid: string, cb: (s: SiteRow[]) => void) =>
  onSnapshot(query(collection(db, 'usernames'), where('uid', '==', uid)), (s) => cb(s.docs.map((d) => ({ name: d.id })).sort((a, b) => a.name.localeCompare(b.name))), () => cb([]))

export interface LinkRow { name: string; url: string }
export const watchLinks = (cb: (l: LinkRow[]) => void, fail: (m: string) => void) =>
  onSnapshot(query(collection(db, 'shortlinks'), orderBy('updatedAt', 'desc')), (s) => cb(s.docs.map((d) => ({ name: d.id, url: String(d.data().url ?? '') }))), () => fail('Could not read short links. Publish the new Firestore rules and make sure your profile has typeowned = admin.'))
export const saveLink = (uid: string, name: string, url: string, isNew: boolean) =>
  setDoc(doc(db, 'shortlinks', name), isNew ? { url, uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() } : { url, uid, updatedAt: serverTimestamp() }, { merge: true })
export const removeLink = (name: string) => deleteDoc(doc(db, 'shortlinks', name))

export async function deleteAccount(u: User, email: string) {
  const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account', login_hint: u.email ?? '' })
  const r = await reauthenticateWithPopup(u, p)
  await post('delete-account', { idToken: await r.user.getIdToken(true), confirmEmail: email })
  await signOut(auth)
}
