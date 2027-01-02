import type { DealerDto } from '@sellox/contracts';
import { whatsappNumber } from '../_lib/phone';

/** Call and WhatsApp buttons. Without a usable number the button says so. */
export function PhoneActions({
  dealer,
  onWhatsApp,
}: {
  readonly dealer: Pick<DealerDto, 'name' | 'phone' | 'whatsapp'>;
  readonly onWhatsApp: () => void;
}) {
  const canWhatsApp = whatsappNumber(dealer) !== null;
  return (
    <>
      {dealer.phone ? (
        <a className="dl-button" href={`tel:${dealer.phone}`} aria-label={`Call ${dealer.name}`}>
          Call
        </a>
      ) : (
        <button type="button" className="dl-button" disabled>
          No phone
        </button>
      )}
      <button
        type="button"
        className="dl-button"
        disabled={!canWhatsApp}
        aria-label={canWhatsApp ? `WhatsApp ${dealer.name}` : 'No WhatsApp number'}
        onClick={onWhatsApp}
      >
        {canWhatsApp ? 'WhatsApp' : 'No WhatsApp'}
      </button>
    </>
  );
}
