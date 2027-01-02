'use client';

import Link from 'next/link';
import { useT } from '../../../components/LocaleProvider';
import { SxIcon } from '../../../components/SxIcon';

/** Guest state of the signed-in list pages at <=900px. */
export function MobileSignInState({
  icon,
  text,
  from,
}: {
  readonly icon: string;
  readonly text: string;
  readonly from: string;
}) {
  const t = useT();
  return (
    <div className="sx-lists-m">
      <div className="sx-lists-state">
        <SxIcon name={icon} size={48} color="var(--sx-ink-muted)" />
        <h1 className="sx-lists-state-title">{t('errorUnauthorized')}</h1>
        <p className="sx-lists-state-text">{text}</p>
        <Link className="sx-lists-btn" href={`/login?from=${encodeURIComponent(from)}`}>
          {t('actionSignIn')}
        </Link>
      </div>
    </div>
  );
}
