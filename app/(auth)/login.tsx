// Login: mobile number + OTP for every role (default), with email + password still available ("Log in with email
// instead"). If phone login isn't set up on the server (provider off) or can't run here, only email + password shows.
import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { API_URL, USE_MOCKS } from '@/api/client';
import { authApi } from '@/api/endpoints';
import { useSession } from '@/auth/session';
import { AppText, Button, Divider, InlineAlert, Logo, Screen, StateView, TextInput } from '@/components/common';
import { OtpLogin } from '@/features/auth/OtpLogin';
import { firebasePhoneSupported } from '@/lib/otp/firebasePhone';
import { makeStyles } from '@/theme';
import { showAlert } from '@/lib/dialog';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Admin test accounts (mock mode). Password for all: password123
const DEMO_ACCOUNTS = [
  { label: 'Kush', email: 'kush@pawsnplay.com' },
  { label: 'Divya', email: 'divya@pawsnplay.com' },
  { label: 'Shreya', email: 'shreya@pawsnplay.com' },
];

// Phone numbers of the mock accounts; the demo code is 123456.
const DEMO_NUMBERS = ['Admin Kush: 98100 00001', 'Dog parent Priya: 98100 00002', 'New number: sign up'];

type Errors = { email?: string; password?: string };

const validate = (email: string, password: string): Errors => ({
  email: !email.trim() ? 'Enter your email' : !EMAIL_RE.test(email.trim()) ? 'Enter a valid email' : undefined,
  password: !password ? 'Enter your password' : undefined,
});

export default function LoginScreen() {
  const styles = useStyles();
  const signIn = useSession((s) => s.signIn);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [usePassword, setUsePassword] = useState(false);
  const otpConfig = useQuery({ queryKey: ['auth', 'otp-config'], queryFn: () => authApi.otpConfig(), staleTime: 5 * 60_000, retry: 1 });
  const provider = otpConfig.data?.provider ?? 'off';
  const otpAvailable = provider === 'dev' || (provider === 'firebase' && firebasePhoneSupported);
  const showOtp = otpAvailable && !usePassword;

  const submit = async () => {
    const next = validate(email, password);
    setErrors(next);
    setFormError(null);
    if (next.email || next.password) return;
    setLoading(true);
    try {
      await signIn(email, password);
      // (auth)/_layout redirects to the role's home once the session has a user.
    } catch (e) {
      setFormError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('password123');
    setErrors({});
    setFormError(null);
  };

  return (
    <Screen scroll centered keyboardAware edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Logo size={132} />
        <AppText variant="heading" align="center">Welcome back</AppText>
      </View>

      {otpConfig.isLoading ? (
        <StateView loading />
      ) : showOtp ? (
        <>
          <OtpLogin provider={provider === 'firebase' ? 'firebase' : 'dev'} demoCode={USE_MOCKS ? '123456' : undefined} />
          <Button title="Log in with email and password instead" variant="link" onPress={() => setUsePassword(true)} style={styles.switch} />
        </>
      ) : (
        <>
          <View style={styles.form}>
            {!!formError && <InlineAlert message={formError} />}

            <TextInput
              label="Email"
              value={email}
              onChangeText={(v) => {
                setEmail(v);
                if (errors.email) setErrors((e) => ({ ...e, email: undefined }));
              }}
              error={errors.email}
              leftIcon="email-outline"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
            />
            <TextInput
              label="Password"
              value={password}
              onChangeText={(v) => {
                setPassword(v);
                if (errors.password) setErrors((e) => ({ ...e, password: undefined }));
              }}
              error={errors.password}
              leftIcon="lock-outline"
              password
              autoComplete="password"
              textContentType="password"
              returnKeyType="go"
              onSubmitEditing={submit}
            />

            <Button
              title="Forgot password?"
              variant="link"
              style={styles.forgot}
              onPress={() => showAlert('Forgot password', 'Password reset is coming soon.')}
            />

            <Button title="Log in" onPress={submit} loading={loading} fullWidth size="lg" />
          </View>
          {otpAvailable && (
            <Button title="Log in with mobile number instead" variant="link" onPress={() => setUsePassword(false)} style={styles.switch} />
          )}
        </>
      )}

      {showOtp ? (
        <AppText variant="caption" align="center" style={styles.footerText}>
          New to Paws N&apos; Play? Enter your mobile number above and we&apos;ll set up your account.
        </AppText>
      ) : (
        <View style={styles.footer}>
          <AppText variant="caption">New to Paws N&apos; Play?</AppText>
          <Button title="Create an account" variant="link" onPress={() => router.push('/register')} />
        </View>
      )}

      {__DEV__ && (
        <AppText variant="caption" align="center" color="textSubtle" style={styles.server}>
          {USE_MOCKS ? 'Using mock data (mock/data)' : `Server: ${API_URL}`}
        </AppText>
      )}

      {USE_MOCKS && (
        <View style={styles.demo}>
          <Divider label={showOtp ? 'Demo numbers (code 123456)' : 'Admin test accounts (mock mode)'} />
          <View style={styles.demoRow}>
            {showOtp
              ? DEMO_NUMBERS.map((n) => <AppText key={n} variant="caption">{n}</AppText>)
              : DEMO_ACCOUNTS.map((a) => <Button key={a.email} title={a.label} variant="outline" size="sm" onPress={() => fillDemo(a.email)} />)}
          </View>
        </View>
      )}
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  header: { alignItems: 'center', gap: t.spacing.sm, marginBottom: t.spacing.xl },
  form: { gap: t.spacing.md },
  forgot: { alignSelf: 'flex-end', marginTop: -t.spacing.xs },
  switch: { alignSelf: 'center' },
  footerText: { marginTop: t.spacing.lg },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: t.spacing.xs, marginTop: t.spacing.lg },
  demo: { gap: t.spacing.md, marginTop: t.spacing.xl },
  server: { marginTop: t.spacing.lg },
  demoRow: { flexDirection: 'row', justifyContent: 'center', gap: t.spacing.sm },
}));
