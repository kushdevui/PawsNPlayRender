// Phone + OTP login for every role (spec §7.17): mobile number -> 6-digit code -> signed in. A number with no
// account goes on to name + email (a new dog parent account). The code comes from Firebase (website and the
// iOS / Android app) or, in local testing, from the server log (dev provider). The session starts with the same
// tokens as password login.
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { authApi } from '@/api/endpoints';
import type { OtpProvider, OtpVerifyResult } from '@/api/types';
import { useSession } from '@/auth/session';
import { AppText, Button, InlineAlert, TextInput } from '@/components/common';
import { PhoneAuthBridge, resetFirebaseCode, sendFirebaseCode, type PhoneCodeSession } from '@/lib/otp/firebasePhone';
import { makeStyles } from '@/theme';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESEND_SECONDS = 30;

/** Last 10 digits of what was typed ("+91 98100 00002", "098100-00002" -> "9810000002"). */
const tenDigits = (v: string) => v.replace(/\D/g, '').slice(-10);
const pretty = (digits: string) => `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;

type Step = 'phone' | 'code' | 'signup';

export function OtpLogin({ provider, demoCode }: { provider: Exclude<OtpProvider, 'off'>; demoCode?: string }) {
  const styles = useStyles();
  const startWithAuth = useSession((s) => s.startWithAuth);
  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [signupToken, setSignupToken] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sentAt, setSentAt] = useState(0);
  const [now, setNow] = useState(0);
  const firebaseSession = useRef<PhoneCodeSession | null>(null);

  // Ticks once a second while the resend countdown runs.
  useEffect(() => {
    if (!sentAt) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [sentAt]);
  useEffect(() => () => resetFirebaseCode(), []);
  const waitSeconds = sentAt ? Math.max(0, RESEND_SECONDS - Math.floor(((now || sentAt) - sentAt) / 1000)) : 0;

  const digits = tenDigits(phone);
  const e164 = `+91${digits}`;

  const run = async (work: () => Promise<void>) => {
    setError(null);
    setLoading(true);
    try {
      await work();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const sendCode = () =>
    run(async () => {
      if (digits.length !== 10) throw new Error('Enter your 10-digit mobile number.');
      if (provider === 'firebase') firebaseSession.current = await sendFirebaseCode(e164);
      else await authApi.otpRequest(e164);
      setCode('');
      setSentAt(Date.now());
      setNow(Date.now());
      setStep('code');
    });

  const finish = async (result: OtpVerifyResult) => {
    if (result.status === 'signed_in') {
      await startWithAuth(result);
      return; // (auth)/_layout sends the user to their home
    }
    setSignupToken(result.signupToken);
    setStep('signup');
  };

  const verify = () =>
    run(async () => {
      if (!/^\d{6}$/.test(code)) throw new Error('Enter the 6-digit code.');
      const body =
        provider === 'firebase'
          ? { firebaseIdToken: await (firebaseSession.current ?? { confirm: () => Promise.reject(new Error('Please request a new code.')) }).confirm(code) }
          : { phone: e164, code };
      await finish(await authApi.otpVerify(body));
    });

  const signup = () =>
    run(async () => {
      if (!name.trim()) throw new Error('Enter your name.');
      if (!EMAIL_RE.test(email.trim())) throw new Error('Enter a valid email address.');
      await startWithAuth(await authApi.otpSignup({ signupToken, name: name.trim(), email: email.trim() }));
    });

  const changeNumber = () => {
    resetFirebaseCode();
    firebaseSession.current = null;
    setError(null);
    setCode('');
    setSentAt(0);
    setStep('phone');
  };

  return (
    <View style={styles.form}>
      {!!error && <InlineAlert message={error} />}

      {step === 'phone' && (
        <>
          <TextInput
            label="Mobile number"
            value={phone}
            onChangeText={(v) => {
              setPhone(v);
              if (error) setError(null);
            }}
            leftIcon="phone-outline"
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            placeholder="98765 43210"
            helperText="India (+91). We'll send a 6-digit code by SMS."
            maxLength={16}
            returnKeyType="go"
            onSubmitEditing={sendCode}
          />
          <Button title="Send code" onPress={sendCode} loading={loading} fullWidth size="lg" />
        </>
      )}

      {step === 'code' && (
        <>
          <AppText variant="body" align="center">{`Enter the code sent to ${pretty(digits)}`}</AppText>
          {!!demoCode && <AppText variant="caption" align="center">{`Demo: the code is ${demoCode}`}</AppText>}
          <TextInput
            label="6-digit code"
            value={code}
            onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
            leftIcon="message-lock-outline"
            keyboardType="number-pad"
            autoComplete="sms-otp"
            textContentType="oneTimeCode"
            maxLength={6}
            returnKeyType="go"
            onSubmitEditing={verify}
          />
          <Button title="Verify and log in" onPress={verify} loading={loading} fullWidth size="lg" />
          <View style={styles.row}>
            <Button title="Change number" variant="link" onPress={changeNumber} />
            <Button
              title={waitSeconds > 0 ? `Resend in ${waitSeconds}s` : 'Resend code'}
              variant="link"
              onPress={sendCode}
              disabled={waitSeconds > 0 || loading}
            />
          </View>
        </>
      )}

      {step === 'signup' && (
        <>
          <AppText variant="subheading" align="center">Welcome! Let&apos;s set up your account</AppText>
          <AppText variant="caption" align="center">{`${pretty(digits)} is verified. Tell us your name and email.`}</AppText>
          <TextInput label="Your name" value={name} onChangeText={setName} leftIcon="account-outline" autoCapitalize="words" autoComplete="name" />
          <TextInput
            label="Email"
            value={email}
            onChangeText={setEmail}
            leftIcon="email-outline"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            returnKeyType="go"
            onSubmitEditing={signup}
          />
          <Button title="Create account" onPress={signup} loading={loading} fullWidth size="lg" />
          <Button title="Use a different number" variant="link" onPress={changeNumber} />
        </>
      )}

      {/* Firebase's robot check: an invisible box on the website, a hidden WebView in the app. */}
      {provider === 'firebase' && <PhoneAuthBridge />}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  form: { gap: t.spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
}));
