/**
 * Firebase for The Pantry: a thin wrapper around core.js, the module every app on the shared
 * backend copies unchanged (see docs/BACKEND.md). The Firebase SDK is loaded lazily, the first
 * time a page needs it (see the session flag below), so pages stay light.
 *
 * Everything here is optional: when `firebaseEnabled` is false the site is local-only.
 */
import { APP_CHECK_SITE_KEY, FIREBASE_CONFIG } from '../config/firebase';
import { createCore, wantsEmulator, type Core, type CoreUser } from './core.js';

/** The app's name on the shared backend: prefix of its collections, functions and storage keys. */
export const APP_NAME = 'pantry';

/**
 * Build-time switch for tests only: `PUBLIC_NO_FIREBASE=1 astro build` makes a copy of the site
 * with no Firebase config at all, so the signed-out, local-only site can be tested without any
 * way of reaching the real project (scripts/e2e-emulator.mjs). The value is fixed into the
 * built files; nothing in a browser can change it, and it can only switch Firebase off.
 */
const OFF = import.meta.env.PUBLIC_NO_FIREBASE === '1';
const CONFIG = OFF ? null : FIREBASE_CONFIG;

/** True when the site was built with a Firebase config (the same on the server and in the browser). */
export const firebaseConfigured = CONFIG !== null;
/** Local testing: localhost with ?emulator in the address talks to the Firebase emulators. */
const emulator = wantsEmulator(APP_NAME);
/** True when sign-in and cloud saving are available. Browser-only when it comes from emulator mode. */
export const firebaseEnabled = firebaseConfigured || emulator;

export type Account = CoreUser;

let core: Core | null = null;
let loading: Promise<Core> | null = null;

/** Load the Firebase SDK and build the core, once. */
export function loadFirebase(): Promise<Core> {
  if (!firebaseEnabled) return Promise.reject(new Error('Sign-in is not set up on this site yet.'));
  if (!loading) {
    loading = (async () => {
      const [app, auth, firestore, functions, appCheck] = await Promise.all([
        import('firebase/app'), import('firebase/auth'), import('firebase/firestore'),
        import('firebase/functions'), import('firebase/app-check'),
      ]);
      const c = createCore({
        appName: APP_NAME,
        sdk: { app, auth, firestore, functions, appCheck },
        config: CONFIG,
        appCheckSiteKey: OFF ? null : APP_CHECK_SITE_KEY,
        emulator,
      });
      // Local testing only: Google's sign-in window cannot be driven by a test, so emulator
      // mode exposes a way to sign in as a made-up account.
      if (c.emulator) (window as any).__emuSignIn = (email: string) => c.emulatorSignIn(email);
      core = c;
      return c;
    })();
    loading.catch(() => { loading = null; });
  }
  return loading;
}

// ---------------------------------------------------------------------------------------------
// Who is signed in, shared by every island on the page
// ---------------------------------------------------------------------------------------------
// The Firebase SDK (with App Check's reCAPTCHA and Google's sign-in iframe) is about 1 MB of
// script and sets third-party cookies, so it is NOT loaded on page load for people who have
// never signed in on this device. A small flag in localStorage remembers that someone signed in
// here; only then does a page start Firebase by itself. Everyone else loads it on the first
// interaction with a sign-in button, or on the Account page.
const SESSION_FLAG = 'pantry.signedIn';
function hadSession(): boolean {
  try { return localStorage.getItem(SESSION_FLAG) === '1'; } catch { return false; }
}
function rememberSession(a: Account | null) {
  try { if (a) localStorage.setItem(SESSION_FLAG, '1'); else localStorage.removeItem(SESSION_FLAG); } catch { /* ignore */ }
}

type Listener = (a: Account | null) => void;
const listeners = new Set<Listener>();
const loadedListeners = new Set<() => void>();
let current: Account | null = null;
let ready = false;
let started = false;

function start() {
  if (started || !firebaseEnabled) return;
  started = true;
  const tell = (a: Account | null) => { current = a; ready = true; rememberSession(a); for (const l of [...listeners]) l(a); };
  loadFirebase()
    .then((c) => { for (const l of [...loadedListeners]) l(); c.onUser(tell); })
    .catch(() => { started = false; tell(null); });
}

/** True once Firebase is loaded, so `signInWithGoogle` can open its window from a click. */
export function firebaseLoaded(): boolean {
  return core !== null;
}

/**
 * Start loading Firebase now (e.g. when a pointer reaches a sign-in button) and call back once
 * it is loaded. Returns a function that stops the call back.
 */
export function prepareSignIn(cb?: () => void): () => void {
  if (cb) { if (core) cb(); else loadedListeners.add(cb); }
  start();
  return () => { if (cb) loadedListeners.delete(cb); };
}

/**
 * Subscribe to sign-in changes; calls back once the state is known. Firebase starts loading
 * only when `eager` is set or someone signed in on this device before; otherwise the state is
 * "signed out" straight away and nothing is downloaded.
 */
export function onAccount(cb: Listener, eager = false): () => void {
  listeners.add(cb);
  if (eager || hadSession()) start();
  if (ready || !firebaseEnabled || !started) cb(current);
  return () => listeners.delete(cb);
}

/**
 * Google sign-in. Call it straight from the click handler with nothing awaited before it:
 * browsers only open the sign-in window in direct response to a click. That is why Firebase is
 * loaded beforehand (see `prepareSignIn`) and this function does not load anything itself.
 */
export function signInWithGoogle(): Promise<Account | null> {
  if (!core) return Promise.reject(new Error(firebaseEnabled ? 'Sign-in is still loading. Try again in a moment.' : 'Sign-in is not set up on this site yet.'));
  return core.signInWithGoogle();
}

export async function signOutNow(): Promise<void> {
  await (await loadFirebase()).signOut();
}

/** Call a Cloud Function. Errors carry a message that is fine to show. */
export async function callFunction<I, O>(name: string, data: I): Promise<O> {
  return (await loadFirebase()).call<O>(name, data);
}
