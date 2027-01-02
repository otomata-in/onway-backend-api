'use client';

import type { DealerDetailDto, DealerDto } from '@sellox/contracts';
import { useState } from 'react';
import type { DealersApi } from '../../../lib/dealersApi';
import { buildInviteLog } from '../_lib/contactForm';
import { formatPhone } from '../_lib/phone';
import {
  INVITE_LANGUAGES,
  buildInvite,
  whatsappUrl,
  type InviteLanguage,
} from '../_lib/whatsappMessage';
import { Dialog } from './Dialog';
import { RadioCards } from './RadioCards';
import { SaveFeedback } from './SaveFeedback';
import { useSaveDealer } from './useSaveDealer';

export function WhatsAppDialog({
  api,
  dealer,
  phone,
  onSaved,
  onReloaded,
  onClose,
}: {
  readonly api: DealersApi;
  readonly dealer: DealerDto;
  readonly phone: string;
  readonly onSaved: (dealer: DealerDetailDto) => void;
  readonly onReloaded: (dealer: DealerDetailDto) => void;
  readonly onClose: () => void;
}) {
  const [language, setLanguage] = useState<InviteLanguage>('en');
  const [texts, setTexts] = useState<Record<InviteLanguage, string>>(() => ({
    en: buildInvite(dealer.name, 'en'),
    ml: buildInvite(dealer.name, 'ml'),
  }));
  const [opened, setOpened] = useState(false);
  const saving = useSaveDealer({ api, dealer, onSaved, onReloaded });
  const text = texts[language];

  return (
    <Dialog
      title="WhatsApp invite"
      subtitle={`${dealer.name}, ${formatPhone(phone)}`}
      busy={saving.busy}
      onClose={onClose}
    >
      <div className="dl-dialog-body">
        <RadioCards
          legend="Language"
          compact
          options={INVITE_LANGUAGES}
          value={language}
          onChange={setLanguage}
        />
        <label className="dl-field">
          <span>Message</span>
          <textarea
            rows={11}
            lang={language}
            value={text}
            onChange={(event) => setTexts({ ...texts, [language]: event.target.value })}
          />
        </label>
      </div>
      <footer className="dl-dialog-foot">
        <SaveFeedback state={saving} />
        {opened ? (
          <>
            <p className="dl-question">Did you send it?</p>
            <div className="dl-button-row">
              <button
                type="button"
                className="dl-button dl-primary"
                disabled={saving.busy}
                onClick={() =>
                  void saving.save(() => api.logContact(dealer.id, buildInviteLog(dealer)))
                }
              >
                {saving.busy ? 'Saving...' : 'Yes, log it'}
              </button>
              <button type="button" className="dl-button" disabled={saving.busy} onClick={onClose}>
                No
              </button>
            </div>
          </>
        ) : (
          <a
            className="dl-button dl-primary dl-wide"
            href={whatsappUrl(phone, text)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpened(true)}
          >
            Open WhatsApp
          </a>
        )}
      </footer>
    </Dialog>
  );
}
