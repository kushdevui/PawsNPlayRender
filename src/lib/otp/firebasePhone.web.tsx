// Firebase phone sign-in on the website: Firebase shows an invisible robot check, sends the SMS, checks the code
// and gives us an ID token; our API checks that token and signs the user in with our own tokens. We don't keep a
// Firebase session (signed out right after). Config comes from EXPO_PUBLIC_FIREBASE_* (public values, not secrets).
// The native app (iOS / Android) uses firebasePhone.tsx, which runs this same flow inside a hidden WebView.
import type { ConfirmationResult, RecaptchaVerifier } from 'firebase/auth';
import { View } from 'react-native';
import { firebaseErrorMessage as message } from './firebaseErrors';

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

/** Where Firebase's invisible robot check renders. Mount it once, next to the phone form. */
export function PhoneAuthBridge() {
  return <View nativeID={RECAPTCHA_CONTAINER_ID} />;
}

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
