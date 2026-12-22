// Friendly text for Firebase phone-auth error codes, shared by the website and the native app.

export function firebaseErrorMessage(e: unknown): string {
  const code = String((e as { code?: unknown })?.code ?? '');
  if (code.includes('invalid-phone-number')) return 'Enter a valid 10-digit mobile number.';
  if (code.includes('too-many-requests') || code.includes('quota-exceeded')) return 'Too many attempts. Please try again in a little while.';
  if (code.includes('invalid-verification-code')) return 'That code is not right. Please check and try again.';
  if (code.includes('code-expired') || code.includes('session-expired')) return 'That code has expired. Please request a new one.';
  if (code.includes('captcha')) return 'The robot check failed. Please try again.';
  if (code.includes('network')) return 'No internet connection. Please try again.';
  return 'Could not send the code. Please try again.';
}
