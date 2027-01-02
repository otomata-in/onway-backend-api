'use client';

import type { DealerDetailDto, DealerDto } from '@sellox/contracts';
import type { DealersApi } from '../../../lib/dealersApi';
import { whatsappNumber } from '../_lib/phone';
import { ContactDialog } from './ContactDialog';
import { WhatsAppDialog } from './WhatsAppDialog';

export type DealerDialogKind = 'contact' | 'whatsapp';

/** The dialogs the list and the dealer page share. */
export function DealerDialogs({
  api,
  dealer,
  kind,
  onSaved,
  onReloaded,
  onClose,
}: {
  readonly api: DealersApi;
  readonly dealer: DealerDto;
  readonly kind: DealerDialogKind;
  readonly onSaved: (dealer: DealerDetailDto) => void;
  readonly onReloaded: (dealer: DealerDetailDto) => void;
  readonly onClose: () => void;
}) {
  const shared = { api, dealer, onReloaded, onClose, onSaved };
  if (kind === 'contact') {
    return <ContactDialog {...shared} />;
  }
  const phone = whatsappNumber(dealer);
  return phone ? <WhatsAppDialog {...shared} phone={phone} /> : null;
}
