'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { WelcomeHero } from '@/components/organisms/WelcomeHero';
import { GateTemplate } from '@/components/templates/GateTemplate';
import { useLocale } from '@/hooks/useLocale';
import { useSessionEmail } from '@/hooks/useSessionEmail';
import { validateEmail } from '@/lib/i18n';

export default function GatePage() {
  const router = useRouter();
  const { locale, setLocale, t, dir, ready: localeReady } = useLocale();
  const { email: sessionEmail, ready: sessionReady, enter } = useSessionEmail();
  const [email, setEmail] = useState('');
  const [gateError, setGateError] = useState('');

  useEffect(() => {
    if (sessionReady && sessionEmail) {
      router.replace('/hall');
    }
  }, [sessionReady, sessionEmail, router]);

  if (!localeReady || !sessionReady) {
    return null;
  }

  if (sessionEmail) {
    return null;
  }

  const emailOk = validateEmail(email) === 'ok';

  const onEnter = () => {
    setGateError('');
    const check = validateEmail(email);
    if (check === 'invalid') {
      setGateError(t.emailInvalid);
      return;
    }
    if (check === 'too_long') {
      setGateError(t.emailTooLong);
      return;
    }
    enter(email);
    router.push('/hall');
  };

  return (
    <GateTemplate dir={dir}>
      <WelcomeHero
        locale={locale}
        t={t}
        email={email}
        emailOk={emailOk}
        gateError={gateError}
        onEmailChange={(value) => {
          setEmail(value);
          setGateError('');
        }}
        onLocaleChange={setLocale}
        onEnter={onEnter}
      />
    </GateTemplate>
  );
}
