import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { AnimationEvent, ChangeEvent } from 'react';

export function usePrivateLogin() {
  const formRef = useRef<HTMLFormElement>(null);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const clear = useCallback(() => {
    // Autofill can update the DOM without updating React's controlled values.
    formRef.current?.querySelectorAll('input').forEach(input => { input.value = ''; });
    setIdentifier('');
    setPassword('');
    setShowPassword(false);
  }, []);

  const blockAutofill = useCallback(() => {
    if (!formRef.current?.querySelector('input:is(:autofill, :-webkit-autofill)')) return false;
    clear();
    return true;
  }, [clear]);

  useLayoutEffect(() => {
    blockAutofill();
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) clear();
      else blockAutofill();
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, [blockAutofill, clear]);

  const onAutofill = (event: AnimationEvent<HTMLFormElement>) => {
    if (event.animationName === 'login-autofill-detected') blockAutofill();
  };

  const changeIdentifier = (event: ChangeEvent<HTMLInputElement>) => {
    if (!blockAutofill()) setIdentifier(event.currentTarget.value);
  };
  const changePassword = (event: ChangeEvent<HTMLInputElement>) => {
    if (!blockAutofill()) setPassword(event.currentTarget.value);
  };

  return {
    formRef, identifier, password, showPassword, setShowPassword,
    clear, blockAutofill, onAutofill, changeIdentifier, changePassword
  };
}
