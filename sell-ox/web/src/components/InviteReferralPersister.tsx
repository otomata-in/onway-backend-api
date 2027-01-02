'use client';

import { useEffect } from 'react';
import { useMobileBarTitle } from '../lib/mobileBar';
import { useT } from './LocaleProvider';

export const PENDING_REFERRAL_STORAGE_KEY = 'sellox.pending_referral_code';

export function InviteReferralPersister({ code }: { readonly code: string }) {
  const t = useT();
  useMobileBarTitle(t('meTileReferrals'));

  useEffect(() => {
    if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
      try {
        window.localStorage.setItem(PENDING_REFERRAL_STORAGE_KEY, code);
      } catch {
        // Ignore storage quota / privacy mode errors
      }
    }
  }, [code]);

  return null;
}
