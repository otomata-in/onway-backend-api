'use client';

import type { DealerDetailDto } from '@sellox/contracts';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import { isNotFound } from '../_lib/errors';
import { isPlainClick, listReturn } from '../_lib/listReturn';
import { memberOptions } from '../_lib/members';
import { lastListHref } from '../_lib/useDealerList';
import { useDealersApi } from '../_lib/useDealersApi';
import { useLoad } from '../_lib/useLoad';
import { usePeople } from '../_lib/usePeople';
import { DealerDialogs, type DealerDialogKind } from './DealerDialogs';
import { DetailsCard, SheetDataCard } from './DetailsCard';
import { EditDealerDialog } from './EditDealerDialog';
import { LoadError, Loading } from './Feedback';
import { FilesCard } from './FilesCard';
import { PhoneActions } from './PhoneActions';
import { CallbackTime, CatalogStatus, StatusPill } from './Status';
import { Timeline } from './Timeline';

export function DealerView({ id }: { readonly id: string }) {
  const api = useDealersApi();
  const { data: dealer, error, reload, setData } = useLoad(useCallback(() => api.get(id), [api, id]));
  const { me, team } = usePeople(api);
  const [dialog, setDialog] = useState<DealerDialogKind | 'edit' | null>(null);

  if (!dealer) {
    return (
      <div className="dl-stack">
        <BackLink />
        {isNotFound(error) ? (
          <p className="dl-state dl-card">This dealer is no longer in the list.</p>
        ) : error ? (
          <LoadError error={error} onRetry={reload} />
        ) : (
          <Loading label="Loading dealer..." />
        )}
      </div>
    );
  }

  const dialogProps = {
    api,
    dealer,
    onSaved: (saved: DealerDetailDto) => {
      setData(saved);
      setDialog(null);
    },
    onReloaded: setData,
    onClose: () => setDialog(null),
  };

  return (
    <div className="dl-stack">
      <BackLink />
      <header className="dl-card dl-dealer-head">
        <div>
          <h1>{dealer.name}</h1>
          <p className="dl-muted">
            {[...new Set([dealer.locality, dealer.district])].filter(Boolean).join(', ')}
          </p>
          <div className="dl-facts-inline">
            <StatusPill stage={dealer.stage} />
            <span>
              Catalog:{' '}
              <CatalogStatus status={dealer.catalogStatus} fileCount={dealer.fileCount} />
            </span>
            <CallbackTime callbackAt={dealer.callbackAt} />
          </div>
        </div>
        <div className="dl-head-actions">
          <PhoneActions dealer={dealer} onWhatsApp={() => setDialog('whatsapp')} />
          {dealer.email ? (
            <a className="dl-button" href={`mailto:${dealer.email}`}>
              Email
            </a>
          ) : null}
          <button
            type="button"
            className="dl-button dl-primary"
            onClick={() => setDialog('contact')}
          >
            Log call
          </button>
        </div>
      </header>

      <div className="dl-columns">
        <div className="dl-stack">
          <FilesCard api={api} dealer={dealer} onDealer={setData} />
          <Timeline activities={dealer.activities} />
        </div>
        <div className="dl-stack">
          <DetailsCard dealer={dealer} onEdit={() => setDialog('edit')} />
          <SheetDataCard data={dealer.sheetData} />
        </div>
      </div>

      {dialog === 'edit' ? (
        <EditDealerDialog
          {...dialogProps}
          members={memberOptions(team, me, dealer.assignee?.id)}
        />
      ) : dialog ? (
        <DealerDialogs {...dialogProps} kind={dialog} />
      ) : null}
    </div>
  );
}

/** Goes back to the same rows at the same place when the person came from the list. */
function BackLink() {
  const router = useRouter();
  return (
    <Link
      href={lastListHref()}
      className="dl-back"
      onClick={(event) => {
        if (listReturn.canGoBack && isPlainClick(event)) {
          event.preventDefault();
          router.back();
        }
      }}
    >
      Back to dealers
    </Link>
  );
}
