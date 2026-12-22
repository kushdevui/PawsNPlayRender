// Firebase phone sign-in in the native app (iOS / Android). Firebase's robot check (reCAPTCHA) only runs in a
// browser, so the app keeps a small hidden WebView that loads the Firebase web SDK and does the same steps as the
// website (firebasePhone.web.tsx): robot check -> SMS -> check the code -> Firebase ID token. The app sends the
// token to our API exactly like the website does. No native Firebase module or google-services file is needed,
// so this works in Expo Go and in EAS builds alike. The WebView pops up only if Google wants a visible challenge.
// Config comes from EXPO_PUBLIC_FIREBASE_* (public values, not secrets; set in eas.json for app builds).
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { makeStyles } from '@/theme';
import { firebaseErrorMessage } from './firebaseErrors';

const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const firebasePhoneSupported = !!(config.apiKey && config.projectId);

export const RECAPTCHA_CONTAINER_ID = 'recaptcha-container';

export interface PhoneCodeSession {
  /** Checks the 6-digit code and returns a fresh Firebase ID token for our API. */
  confirm: (code: string) => Promise<string>;
}

/** Same Firebase JS version as the website build (package.json), served by Google. */
const FIREBASE_JS = 'https://www.gstatic.com/firebasejs/13.5.1';
/** The page runs as if on Firebase's own domain, which is always an authorised domain for the robot check. */
const BASE_URL = `https://${config.authDomain || `${config.projectId}.firebaseapp.com`}/`;
const READY_TIMEOUT_MS = 20_000;
const SEND_TIMEOUT_MS = 120_000;
const CONFIRM_TIMEOUT_MS = 30_000;
/** Show the WebView if sending takes longer than this (Google may be showing a picture challenge). */
const CHALLENGE_AFTER_MS = 1500;

const PAGE = `<!doctype html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<style>html,body{margin:0;padding:0;background:#fff;font-family:-apple-system,Roboto,sans-serif}</style></head>
<body><div id="${RECAPTCHA_CONTAINER_ID}"></div>
<script type="module">
const post = (m) => window.ReactNativeWebView.postMessage(JSON.stringify(m));
const fail = (e) => ({ code: String((e && e.code) || ''), message: String((e && e.message) || e) });
try {
  const { initializeApp } = await import('${FIREBASE_JS}/firebase-app.js');
  const A = await import('${FIREBASE_JS}/firebase-auth.js');
  const auth = A.getAuth(initializeApp(${JSON.stringify(config)}));
  auth.useDeviceLanguage();
  let verifier = null, result = null;
  const box = document.getElementById('${RECAPTCHA_CONTAINER_ID}');
  const clear = () => {
    try { verifier && verifier.clear(); } catch (e) {}
    verifier = null;
    box.replaceChildren();
  };
  window.__otp = async ({ id, op, arg }) => {
    try {
      if (op === 'send') {
        clear(); result = null;
        // A fresh box each time: a stalled earlier check can't block a new one.
        const el = document.createElement('div');
        box.replaceChildren(el);
        verifier = new A.RecaptchaVerifier(auth, el, { size: 'invisible' });
        result = await A.signInWithPhoneNumber(auth, arg, verifier);
        post({ id, ok: true, value: '' });
      } else if (op === 'confirm') {
        if (!result) throw { code: 'code-expired' };
        const cred = await result.confirm(arg);
        const token = await cred.user.getIdToken(true);
        await A.signOut(auth);
        post({ id, ok: true, value: token });
      } else {
        clear(); result = null;
        post({ id, ok: true, value: '' });
      }
    } catch (e) {
      if (op === 'send') clear();
      post({ id, ok: false, ...fail(e) });
    }
  };
  post({ ready: true });
} catch (e) {
  post({ ready: false, ...fail(e) });
}
</script></body></html>`;

type Op = 'send' | 'confirm' | 'reset';
type Reply = { ready?: boolean; id?: number; ok?: boolean; value?: string; code?: string; message?: string };

// One bridge is mounted at a time (by the phone login form); these module-level handles talk to it.
/** The parts of the WebView handle we use. */
type WebViewHandle = Pick<WebView, 'injectJavaScript' | 'reload'>;
let webview: WebViewHandle | null = null;
let ready = false;
/** The page failed to load (e.g. no internet at the time); the next send reloads it once. */
let loadFailed = false;
let readyWaiters: ((ok: boolean) => void)[] = [];
let showChallenge: ((show: boolean) => void) | null = null;
const pending = new Map<number, { resolve: (v: string) => void; reject: (e: Error) => void }>();
let nextId = 1;

const NOT_READY = 'Could not start the phone check. Check your internet connection and try again.';

function settleReady(ok: boolean) {
  ready = ok;
  loadFailed = !ok;
  const waiters = readyWaiters;
  readyWaiters = [];
  waiters.forEach((w) => w(ok));
}

function waitUntilReady(): Promise<void> {
  if (!webview) return Promise.reject(new Error(NOT_READY));
  if (ready) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      readyWaiters = readyWaiters.filter((w) => w !== done);
      reject(new Error(NOT_READY));
    }, READY_TIMEOUT_MS);
    const done = (ok: boolean) => {
      clearTimeout(timer);
      if (ok) resolve();
      else reject(new Error(NOT_READY));
    };
    readyWaiters.push(done);
  });
}

function failAll(message: string) {
  pending.forEach((p) => p.reject(new Error(message)));
  pending.clear();
}

async function call(op: Op, arg: string, timeoutMs: number): Promise<string> {
  await waitUntilReady();
  const id = nextId++;
  return new Promise<string>((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(Object.assign(new Error('timeout'), { code: 'network-timeout' }));
    }, timeoutMs);
    pending.set(id, {
      resolve: (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      reject: (e) => {
        clearTimeout(timer);
        reject(e);
      },
    });
    webview?.injectJavaScript(`window.__otp && window.__otp(${JSON.stringify({ id, op, arg })}); true;`);
  });
}

function onMessage(event: WebViewMessageEvent) {
  let reply: Reply;
  try {
    reply = JSON.parse(event.nativeEvent.data) as Reply;
  } catch {
    return;
  }
  if (reply.ready !== undefined) {
    settleReady(reply.ready);
    return;
  }
  if (reply.id === undefined) return;
  const waiting = pending.get(reply.id);
  if (!waiting) return;
  pending.delete(reply.id);
  if (reply.ok) waiting.resolve(reply.value ?? '');
  else waiting.reject(Object.assign(new Error(reply.message ?? 'failed'), { code: reply.code ?? '' }));
}

/** The hidden WebView that runs Firebase's phone check. Mount it once, next to the phone form. */
export function PhoneAuthBridge() {
  const styles = useStyles();
  const [challenge, setChallenge] = useState(false);

  useEffect(() => {
    showChallenge = setChallenge;
    return () => {
      showChallenge = null;
      webview = null;
      settleReady(false);
      failAll('Please request a new code.');
    };
  }, []);

  if (!firebasePhoneSupported) return null;

  return (
    <View style={challenge ? styles.challenge : styles.hidden} pointerEvents={challenge ? 'auto' : 'none'}>
      <WebView
        ref={(ref) => {
          webview = ref;
        }}
        source={{ html: PAGE, baseUrl: BASE_URL }}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        thirdPartyCookiesEnabled
        sharedCookiesEnabled
        onMessage={onMessage}
        onLoadStart={() => {
          ready = false;
          loadFailed = false;
        }}
        onError={() => settleReady(false)}
        onHttpError={() => settleReady(false)}
        style={styles.webview}
      />
    </View>
  );
}

/** Sends the SMS code (after Firebase's robot check, which may briefly show a picture challenge). */
export async function sendFirebaseCode(phoneE164: string): Promise<PhoneCodeSession> {
  if (!firebasePhoneSupported) throw new Error('Phone login is not set up yet. Please use email and password.');
  // A failed earlier load (e.g. no internet then) gets one fresh try.
  if (webview && loadFailed) {
    loadFailed = false;
    webview.reload();
  }
  const challengeTimer = setTimeout(() => showChallenge?.(true), CHALLENGE_AFTER_MS);
  try {
    await call('send', phoneE164, SEND_TIMEOUT_MS);
  } catch (e) {
    if ((e as Error).message === NOT_READY) throw e;
    throw new Error(firebaseErrorMessage(e));
  } finally {
    clearTimeout(challengeTimer);
    showChallenge?.(false);
  }
  return {
    confirm: async (code) => {
      try {
        return await call('confirm', code, CONFIRM_TIMEOUT_MS);
      } catch (e) {
        throw new Error(firebaseErrorMessage(e));
      }
    },
  };
}

export function resetFirebaseCode(): void {
  if (webview && ready) call('reset', '', CONFIRM_TIMEOUT_MS).catch(() => undefined);
}

/** Room for Google's picture challenge when it appears. */
const CHALLENGE_HEIGHT = 520;

const useStyles = makeStyles((t) => ({
  // Kept rendering (not unmounted) so the page and its Firebase session survive between "send" and "confirm".
  hidden: { position: 'absolute', width: 1, height: 1, opacity: 0, overflow: 'hidden', left: 0, bottom: 0 },
  challenge: { height: CHALLENGE_HEIGHT, width: '100%', borderRadius: t.radius.md, overflow: 'hidden' },
  webview: { flex: 1, backgroundColor: t.colors.background },
}));
