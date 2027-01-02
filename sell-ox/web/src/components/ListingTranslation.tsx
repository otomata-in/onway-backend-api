'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { ByoAiError, useByoAiConfig } from '../lib/byoAi';
import { translateListing, type ListingTranslationText } from '../lib/byoAiFeatures';
import { WEB_LOCALE_METADATA, type SupportedWebLocale } from '../lib/seoMetadata';
import { useWebLocale } from './LocaleProvider';

interface ListingTranslationProps {
  readonly listingId: string;
  readonly title: string;
  readonly description: string;
}

const TEXT_STYLE: CSSProperties = {
  margin: 0,
  fontSize: '15px',
  color: 'var(--sx-ink-secondary)',
  lineHeight: 1.65,
  whiteSpace: 'pre-line',
};

/**
 * The listing's description, which visitors with their own AI key can read in the site language.
 * The server always renders the original.
 */
export function ListingTranslation(props: ListingTranslationProps) {
  const config = useByoAiConfig();
  const { locale } = useWebLocale();
  // Listings are stored in English, so there is nothing to translate on the English site.
  if (!config || locale === 'en') return <p style={TEXT_STYLE}>{props.description}</p>;
  return (
    <TranslatedDescription
      key={locale}
      {...props}
      locale={locale}
      auto={config.autoTranslateListings}
    />
  );
}

function TranslatedDescription({
  listingId,
  title,
  description,
  locale,
  auto,
}: ListingTranslationProps & { readonly locale: SupportedWebLocale; readonly auto: boolean }) {
  const language = WEB_LOCALE_METADATA[locale];
  const [translation, setTranslation] = useState<ListingTranslationText | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestRef = useRef<AbortController | null>(null);

  const translate = useCallback(async () => {
    const controller = new AbortController();
    requestRef.current = controller;
    setBusy(true);
    setError(null);
    try {
      const result = await translateListing({
        listingId,
        title,
        description,
        language: WEB_LOCALE_METADATA[locale],
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      setTranslation(result);
      setShowOriginal(false);
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(
        err instanceof ByoAiError ? err.message : 'Could not translate this listing right now.',
      );
    } finally {
      if (requestRef.current === controller) setBusy(false);
    }
  }, [listingId, title, description, locale]);

  useEffect(() => {
    if (auto) void translate();
    return () => requestRef.current?.abort();
  }, [auto, translate]);

  const showTranslation = translation !== null && !showOriginal;
  const buttonLabel = busy
    ? `Translating to ${language.nativeName}…`
    : showTranslation
      ? 'Translated with your AI · Show original'
      : translation
        ? `Show ${language.nativeName} translation`
        : `Translate to ${language.nativeName}`;

  return (
    <>
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          if (translation) setShowOriginal(!showOriginal);
          else void translate();
        }}
        style={{
          margin: '4px 0 8px',
          padding: '6px 12px',
          maxWidth: '100%',
          borderRadius: '999px',
          border: '1px solid var(--sx-brand-border)',
          backgroundColor: 'var(--sx-brand-soft)',
          color: 'var(--sx-brand)',
          fontSize: '12.5px',
          fontWeight: 700,
          cursor: busy ? 'wait' : 'pointer',
        }}
      >
        {buttonLabel}
      </button>
      {error ? (
        <div role="alert" style={{ marginBottom: '8px', fontSize: '13px', color: 'var(--sx-danger)' }}>
          {error}
        </div>
      ) : null}
      {showTranslation ? (
        <>
          <p
            lang={language.bcp47}
            dir={language.dir}
            style={{ ...TEXT_STYLE, color: 'var(--sx-ink)', fontWeight: 700 }}
          >
            {translation.title}
          </p>
          <p lang={language.bcp47} dir={language.dir} style={TEXT_STYLE}>
            {translation.description}
          </p>
        </>
      ) : (
        <p style={TEXT_STYLE}>{description}</p>
      )}
    </>
  );
}
