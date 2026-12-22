// Firebase phone sign-in on the website: Firebase shows an invisible robot check, sends the SMS, checks the code
// and gives us an ID token; our API checks that token and signs the user in with our own tokens. We don't keep a
// Firebase session (signed out right after). Config comes from EXPO_PUBLIC_FIREBASE_* (public values, not secrets).
import type { ConfirmationResult, RecaptchaVerifier } from 'firebase/auth';

// Phone login on the website needs the Firebase web config at build time.
export const firebasePhoneSupported = !!(process.env.EXPO_PUBLIC_FIREBASE_API_KEY && process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID);

export const RECAPTCHA_CONTAINER_ID = 'recaptcha-container';

export interface PhoneCodeSession {
  confirm: (code: string) => Promise<string>;
}

const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

let verifier: RecaptchaVerifier | null = null;

/** Friendly text for Firebase's error codes. */
const message = (e: unknown): string => {
  const code = (e as { code?: string })?.code ?? '';
  if (code.includes('invalid-phone-number')) return 'Enter a valid 10-digit mobile number.';
  if (code.includes('too-many-requests') || code.includes('quota-exceeded')) return 'Too many attempts. Please try again in a little while.';
  if (code.includes('invalid-verification-code')) return 'That code is not right. Please check and try again.';
  if (code.includes('code-expired')) return 'That code has expired. Please request a new one.';
  if (code.includes('captcha')) return 'The robot check failed. Please try again.';
  if (code.includes('network')) return 'No internet connection. Please try again.';
  return 'Could not send the code. Please try again.';
};

async function firebaseAuth() {
  if (!config.apiKey || !config.projectId) throw new Error('Phone login is not set up yet. Please use email and password.');
  const [{ getApps, initializeApp }, auth] = await Promise.all([import('firebase/app'), import('firebase/auth')]);
  const app = getApps()[0] ?? initializeApp(config);
  const instance = auth.getAuth(app);
  instance.useDeviceLanguage();
  return { auth, instance };
}

/** Sends the SMS code (after the invisible robot check rendered into #recaptcha-container). */
export async function sendFirebaseCode(phoneE164: string): Promise<PhoneCodeSession> {
  const { auth, instance } = await firebaseAuth();
  try {
    verifier?.clear();
    verifier = new auth.RecaptchaVerifier(instance, RECAPTCHA_CONTAINER_ID, { size: 'invisible' });
    const result: ConfirmationResult = await auth.signInWithPhoneNumber(instance, phoneE164, verifier);
    return {
      confirm: async (code) => {
        try {
          const cred = await result.confirm(code);
          const token = await cred.user.getIdToken(true);
          await auth.signOut(instance);
          return token;
        } catch (e) {
          throw new Error(message(e));
        }
      },
    };
  } catch (e) {
    resetFirebaseCode();
    throw new Error(message(e));
  }
}

export function resetFirebaseCode(): void {
  try {
    verifier?.clear();
  } catch {
    // already cleared
  }
  verifier = null;
}
