'use client';

import { useT } from '../../../components/LocaleProvider';

export function MobileLoadingState() {
  const t = useT();
  return (
    <div className="sx-lists-m">
      <div className="sx-lists-state">
        <span className="sx-lists-spinner" role="status" aria-label={t('statusLoading')} />
      </div>
    </div>
  );
}
