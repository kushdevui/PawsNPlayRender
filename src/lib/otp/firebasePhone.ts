// Firebase phone sign-in, native (iOS / Android). The Firebase web SDK can't show its robot check inside the
// native app, so phone login there needs the native Firebase module in a custom app build (later). Until then the
// login screen falls back to email + password on native when the provider is Firebase.

export const firebasePhoneSupported = false;

export const RECAPTCHA_CONTAINER_ID = 'recaptcha-container';

export interface PhoneCodeSession {
  /** Checks the 6-digit code and returns a fresh Firebase ID token for our API. */
  confirm: (code: string) => Promise<string>;
}

export async function sendFirebaseCode(_phoneE164: string): Promise<PhoneCodeSession> {
  throw new Error('Phone login is not available in this version of the app yet. Please use email and password.');
}

export function resetFirebaseCode(): void {}
