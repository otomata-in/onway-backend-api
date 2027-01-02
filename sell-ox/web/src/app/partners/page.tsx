'use client';

import Link from 'next/link';
import {
  type ChangeEvent,
  type CSSProperties,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  ConsumerApiError,
  type DealerCatalogSourceDto,
  type DealerCatalogSourceType,
  type DealerLeadDto,
  type DealerLeadStage,
  type DiscoverPartnerDealersResponse,
  type ParsedWhatsappCarStockItem,
  type SyncPartnerCatalogSourceResponse,
  type WebAuthSession,
  createPartnerCatalogSource,
  discoverPartnerDealers,
  fetchPartnerCatalogSources,
  fetchPartnerLeads,
  formatInr,
  parseWhatsappCarStock,
  readWebSession,
  resolveConsumerApiBaseUrl,
  subscribeWebSession,
  syncPartnerCatalogSource,
  updatePartnerLead,
} from '../../lib/consumerApi';
import { useT } from '../../components/LocaleProvider';
import { useMobileBarTitle } from '../../lib/mobileBar';

// ============================================================================
// Constants & Helpers
// ============================================================================

type PartnerTab = 'discovery' | 'sync' | 'health';
type SyncChannel = 'sheet_csv' | 'whatsapp' | 'website' | 'api_push';

const KERALA_DISTRICTS = [
  'Thrissur',
  'Ernakulam',
  'Kozhikode',
  'Thiruvananthapuram',
  'Palakkad',
  'Malappuram',
  'Kannur',
  'Kottayam',
  'Kollam',
  'Alappuzha',
  'Idukki',
  'Pathanamthitta',
  'Wayanad',
  'Kasaragod',
] as const;

const LEAD_STAGES: readonly DealerLeadStage[] = [
  'DISCOVERED',
  'CONTACTED',
  'CONSENTED',
  'LIVE_SYNCING',
  'REJECTED',
];

const STAGE_FILTER_OPTIONS = ['ALL', ...LEAD_STAGES] as const;
type StageFilter = (typeof STAGE_FILTER_OPTIONS)[number];

const CONSENT_DECLARATION_TEXT =
  'I confirm I own or have written authorization from this showroom to publish these vehicle listings and photos on Sell-Ox under DPDP & copyright terms';

const SAMPLE_WHATSAPP_BROADCAST = `2021 Maruti Suzuki Swift ZXI+ Petrol
KL-08-BV-4421 | 32,000 km | Single Owner | Manual
Thrissur Punkunnam | ₹6.95 Lakh

2020 Hyundai Creta SX Diesel Automatic
KL-07-CT-8890 | 48,500 km | Panoramic Sunroof
Kochi Edappally | ₹12.40 Lakh

2019 Toyota Innova Crysta 2.4 VX 7-Seater Diesel
KL-11-BQ-1122 | 76,000 km | Company Service
Kozhikode Bypass | ₹16.85 Lakh`;

function formatErrorMessage(err: unknown): string {
  if (err instanceof ConsumerApiError) {
    return `${err.message} (${err.code})`;
  }
  if (err instanceof Error) {
    return err.message;
  }
  return 'Unexpected error occurred. Please try again.';
}

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) {
    return 'Never';
  }
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) {
    return iso;
  }
  return dt.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function normalizeWhatsappPhone(phone: string | null): string {
  if (!phone) {
    return '';
  }
  const digits = phone.replace(/[^\d]/g, '');
  if (digits.length === 10) {
    return `91${digits}`;
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return `91${digits.slice(1)}`;
  }
  return digits;
}

function buildWhatsappPitchUrl(lead: DealerLeadDto): string {
  const showroomName = lead.name.trim() || 'your showroom';
  const district = lead.district.trim() || 'Kerala';
  const text = [
    `Hello ${showroomName} team,`,
    '',
    `You are invited to join Sell-Ox (Onway Market) as a verified dealer in ${district}. It is free: 200 ads every month and 0% commission.`,
    'Sync your used-car stock effortlessly via Google Sheets, WhatsApp stock forwards, or your showroom website — with automatic sold-car updates and direct zero-commission buyer leads.',
    'Start here and send your GST number for a quick check: https://onwaymarket.in/broker',
    '',
    `നമസ്കാരം ${showroomName} ടീം,`,
    `${district}-ലെ വെരിഫൈഡ് ഡീലർ ആയി Sell-Ox (Onway Market)-ലേക്ക് സ്വാഗതം! മാസം 200 പരസ്യം സൗജന്യം, കമ്മീഷൻ ഇല്ല.`,
    'Google Sheets, WhatsApp സ്റ്റോക്ക് മെസ്സേജ്, അല്ലെങ്കിൽ നിങ്ങളുടെ ഷോറൂം വെബ്സൈറ്റ് വഴി കാർ സ്റ്റോക്ക് എളുപ്പത്തിൽ സിങ്ക് ചെയ്യാം: https://onwaymarket.in/broker',
  ].join('\n');

  const phoneDigits = normalizeWhatsappPhone(lead.phone);
  const encoded = encodeURIComponent(text);
  return phoneDigits
    ? `https://wa.me/${phoneDigits}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

function getStageBadgeStyle(stage: string): CSSProperties {
  switch (stage) {
    case 'LIVE_SYNCING':
      return {
        backgroundColor: 'var(--sx-fp-great-deal-soft)',
        color: 'var(--sx-fp-great-deal)',
        border: '1px solid var(--sx-trust-border)',
      };
    case 'CONSENTED':
      return {
        backgroundColor: 'var(--sx-trust-soft)',
        color: 'var(--sx-trust)',
        border: '1px solid var(--sx-trust-border)',
      };
    case 'CONTACTED':
      return {
        backgroundColor: 'var(--sx-fp-fair-price-soft)',
        color: 'var(--sx-fp-fair-price)',
        border: '1px solid var(--sx-brand-border)',
      };
    case 'REJECTED':
      return {
        backgroundColor: 'var(--sx-danger-soft)',
        color: 'var(--sx-danger)',
        border: '1px solid var(--sx-danger)',
      };
    default:
      return {
        backgroundColor: 'var(--sx-surface-elevated)',
        color: 'var(--sx-ink-secondary)',
        border: '1px solid var(--sx-border)',
      };
  }
}

function getSyncStatusStyle(status: string | null): CSSProperties {
  const normalized = (status ?? 'PENDING').toUpperCase();
  if (normalized === 'SUCCESS' || normalized === 'OK' || normalized === 'COMPLETED') {
    return {
      backgroundColor: 'var(--sx-fp-great-deal-soft)',
      color: 'var(--sx-fp-great-deal)',
      border: '1px solid var(--sx-trust-border)',
    };
  }
  if (normalized === 'PARTIAL' || normalized === 'WARNING') {
    return {
      backgroundColor: 'var(--sx-gold-soft)',
      color: 'var(--sx-gold)',
      border: '1px solid var(--sx-gold-border)',
    };
  }
  if (normalized === 'FAILED' || normalized === 'ERROR') {
    return {
      backgroundColor: 'var(--sx-danger-soft)',
      color: 'var(--sx-danger)',
      border: '1px solid var(--sx-danger)',
    };
  }
  return {
    backgroundColor: 'var(--sx-surface-elevated)',
    color: 'var(--sx-ink-muted)',
    border: '1px solid var(--sx-border)',
  };
}

function extractSummaryNumber(
  summary: Readonly<Record<string, unknown>> | null,
  keys: readonly string[],
): number {
  if (!summary) {
    return 0;
  }
  for (const key of keys) {
    const val = summary[key];
    if (typeof val === 'number' && Number.isFinite(val)) {
      return val;
    }
  }
  return 0;
}

// ============================================================================
// Shared Styles
// ============================================================================

const cardStyle: CSSProperties = {
  backgroundColor: 'var(--sx-surface)',
  border: '1px solid var(--sx-border)',
  borderRadius: '14px',
  padding: '18px 20px',
  boxShadow: 'var(--sx-shadow-sm)',
};

const inputStyle: CSSProperties = {
  width: '100%',
  padding: '9px 12px',
  borderRadius: '9px',
  border: '1px solid var(--sx-border)',
  backgroundColor: 'var(--sx-surface-subtle)',
  color: 'var(--sx-ink)',
  fontSize: '13px',
  outline: 'none',
};

const primaryButtonStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '6px',
  padding: '9px 16px',
  borderRadius: '9px',
  border: 'none',
  backgroundColor: 'var(--sx-brand)',
  color: '#FFFFFF',
  fontSize: '13px',
  fontWeight: 700,
  cursor: 'pointer',
};

const secondaryButtonStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '6px',
  padding: '8px 14px',
  borderRadius: '9px',
  border: '1px solid var(--sx-border)',
  backgroundColor: 'var(--sx-surface-elevated)',
  color: 'var(--sx-ink)',
  fontSize: '13px',
  fontWeight: 600,
  cursor: 'pointer',
};

// ============================================================================
// Main Portal Component
// ============================================================================

export default function PartnersPortalPage() {
  const t = useT();
  useMobileBarTitle('Partners');
  const [session, setSession] = useState<WebAuthSession | null>(null);
  const [activeTab, setActiveTab] = useState<PartnerTab>('discovery');

  // Tab 1: Kerala District Discovery & B2B CRM
  const [selectedDistrict, setSelectedDistrict] = useState<string>('Thrissur');
  const [filterByDistrict, setFilterByDistrict] = useState<boolean>(true);
  const [stageFilter, setStageFilter] = useState<StageFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [leads, setLeads] = useState<readonly DealerLeadDto[]>([]);
  const [leadSummary, setLeadSummary] = useState<Readonly<Record<string, number>>>({});
  const [leadsLoading, setLeadsLoading] = useState<boolean>(false);
  const [leadsError, setLeadsError] = useState<string | null>(null);
  const [discovering, setDiscovering] = useState<boolean>(false);
  const [discoverResult, setDiscoverResult] =
    useState<DiscoverPartnerDealersResponse | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  // Only rows being edited have a draft; the others show the saved number.
  const [phoneDrafts, setPhoneDrafts] = useState<Record<string, string>>({});
  const [phoneErrors, setPhoneErrors] = useState<Record<string, string>>({});
  const [savingLeadId, setSavingLeadId] = useState<string | null>(null);
  const [leadFeedback, setLeadFeedback] = useState<string | null>(null);

  // Tab 2: Consented Catalog Sync Manager
  const [activeChannel, setActiveChannel] = useState<SyncChannel>('sheet_csv');
  const [consentAccepted, setConsentAccepted] = useState<boolean>(false);
  const [sourceName, setSourceName] = useState<string>('');
  const [linkedLeadId, setLinkedLeadId] = useState<string>('');
  const [syncIntervalHours, setSyncIntervalHours] = useState<number>(12);
  const [publishImmediately, setPublishImmediately] = useState<boolean>(true);

  // Channel A: Google Sheet / CSV
  const [sheetOrCsvMode, setSheetOrCsvMode] = useState<'GOOGLE_SHEET' | 'CSV'>('GOOGLE_SHEET');
  const [googleSheetUrl, setGoogleSheetUrl] = useState<string>('');
  const [csvText, setCsvText] = useState<string>('');
  const [csvFileName, setCsvFileName] = useState<string | null>(null);
  const [channelAUseAi, setChannelAUseAi] = useState<boolean>(true);

  // Channel B: WhatsApp / Disordered Stock Paste (AI Smart Organizer)
  const [whatsappText, setWhatsappText] = useState<string>('');
  const [whatsappUseAi, setWhatsappUseAi] = useState<boolean>(true);
  const [parsingWhatsapp, setParsingWhatsapp] = useState<boolean>(false);
  const [parsedWhatsappItems, setParsedWhatsappItems] = useState<
    readonly ParsedWhatsappCarStockItem[]
  >([]);
  const [parsedWhatsappEngine, setParsedWhatsappEngine] = useState<
    'ai_gemini' | 'deterministic_fallback' | null
  >(null);
  const [parsedWhatsappWarnings, setParsedWhatsappWarnings] = useState<
    readonly string[]
  >([]);

  // Channel C: Dealer's Own First-Party Website Feed
  const [websiteFeedUrl, setWebsiteFeedUrl] = useState<string>('');

  // Channel D: Partner REST / DMS Push API
  const [createdApiSourceId, setCreatedApiSourceId] = useState<string>('');
  const [copiedSnippet, setCopiedSnippet] = useState<'json' | 'curl' | null>(null);

  // Shared Sync Action State
  const [syncBusy, setSyncBusy] = useState<boolean>(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncResponse, setLastSyncResponse] =
    useState<SyncPartnerCatalogSourceResponse | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  // Tab 3: Sync Health & Auto-Sold Monitor
  const [sources, setSources] = useState<readonly DealerCatalogSourceDto[]>([]);
  const [sourcesLoading, setSourcesLoading] = useState<boolean>(false);
  const [sourcesError, setSourcesError] = useState<string | null>(null);
  const [syncingSourceId, setSyncingSourceId] = useState<string | null>(null);
  const [healthBanner, setHealthBanner] = useState<string | null>(null);

  useEffect(() => {
    setSession(readWebSession());
    return subscribeWebSession(() => {
      setSession(readWebSession());
    });
  }, []);

  const loadLeads = useCallback(async () => {
    setLeadsLoading(true);
    setLeadsError(null);
    try {
      const res = await fetchPartnerLeads({
        ...(filterByDistrict ? { district: selectedDistrict } : {}),
        ...(stageFilter !== 'ALL' ? { stage: stageFilter } : {}),
        ...(searchQuery.trim() ? { q: searchQuery.trim() } : {}),
      });
      setLeads(res.items ?? []);
      setLeadSummary(res.summary ?? {});
      setNoteDrafts((prev) => {
        const next = { ...prev };
        for (const lead of res.items ?? []) {
          if (next[lead.id] === undefined) {
            next[lead.id] = lead.notes ?? '';
          }
        }
        return next;
      });
    } catch (err) {
      setLeadsError(formatErrorMessage(err));
    } finally {
      setLeadsLoading(false);
    }
  }, [filterByDistrict, searchQuery, selectedDistrict, stageFilter]);

  const loadSources = useCallback(async () => {
    setSourcesLoading(true);
    setSourcesError(null);
    try {
      const res = await fetchPartnerCatalogSources();
      setSources(res.items ?? []);
    } catch (err) {
      setSourcesError(formatErrorMessage(err));
    } finally {
      setSourcesLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!session) {
      return;
    }
    void loadLeads();
  }, [loadLeads, session]);

  useEffect(() => {
    if (!session) {
      return;
    }
    void loadSources();
  }, [loadSources, session]);

  // Derived KPIs
  const totalLeadsCount = leadSummary['total'] ?? leads.length;

  const consentedOrLiveCount = useMemo(() => {
    return (leadSummary['CONSENTED'] ?? 0) + (leadSummary['LIVE_SYNCING'] ?? 0);
  }, [leadSummary]);

  const totalActiveSyncedCars = useMemo(() => {
    return sources.reduce((acc, s) => acc + (s.activeCarsCount ?? 0), 0);
  }, [sources]);

  // ============================================================================
  // Tab 1 Handlers
  // ============================================================================

  const handleDiscoverShowrooms = async () => {
    setDiscovering(true);
    setLeadsError(null);
    setLeadFeedback(null);
    try {
      const res = await discoverPartnerDealers({
        district: selectedDistrict,
        state: 'Kerala',
      });
      setDiscoverResult(res);
      setLeadFeedback(
        `Discovered ${res.discoveredCount} showrooms in ${res.district} (${res.createdCount} new, ${res.updatedCount} updated).`,
      );
      await loadLeads();
    } catch (err) {
      setLeadsError(formatErrorMessage(err));
    } finally {
      setDiscovering(false);
    }
  };

  const handleStageChange = async (leadId: string, nextStage: string) => {
    setSavingLeadId(leadId);
    setLeadsError(null);
    setLeadFeedback(null);
    try {
      const updated = await updatePartnerLead(leadId, { stage: nextStage });
      setLeads((prev) => prev.map((item) => (item.id === leadId ? updated : item)));
      setLeadFeedback(`Updated "${updated.name}" stage to ${updated.stage}.`);
      await loadLeads();
    } catch (err) {
      setLeadsError(formatErrorMessage(err));
    } finally {
      setSavingLeadId(null);
    }
  };

  const handleSaveNotes = async (lead: DealerLeadDto) => {
    const notesValue = (noteDrafts[lead.id] ?? '').trim();
    setSavingLeadId(lead.id);
    setLeadsError(null);
    setLeadFeedback(null);
    try {
      const updated = await updatePartnerLead(lead.id, { notes: notesValue });
      setLeads((prev) => prev.map((item) => (item.id === lead.id ? updated : item)));
      setNoteDrafts((prev) => ({ ...prev, [lead.id]: updated.notes ?? '' }));
      setLeadFeedback(`Saved CRM notes for "${updated.name}".`);
    } catch (err) {
      setLeadsError(formatErrorMessage(err));
    } finally {
      setSavingLeadId(null);
    }
  };

  const handlePhoneDraftChange = (leadId: string, value: string) => {
    setPhoneDrafts((prev) => ({ ...prev, [leadId]: value }));
    setPhoneErrors(({ [leadId]: _cleared, ...rest }) => rest);
  };

  const handleSavePhone = async (lead: DealerLeadDto) => {
    const phone = (phoneDrafts[lead.id] ?? lead.phone ?? '').trim();
    setSavingLeadId(lead.id);
    setPhoneErrors(({ [lead.id]: _cleared, ...rest }) => rest);
    setLeadFeedback(null);
    try {
      const updated = await updatePartnerLead(lead.id, { phone: phone || null });
      setLeads((prev) => prev.map((item) => (item.id === lead.id ? updated : item)));
      setPhoneDrafts(({ [lead.id]: _saved, ...rest }) => rest);
      setLeadFeedback(
        updated.phone
          ? `Saved ${updated.phone} for "${updated.name}".`
          : `Removed the phone number of "${updated.name}".`,
      );
    } catch (err) {
      // Shown in the row: the page's own error banner can be far above it.
      setPhoneErrors((prev) => ({
        ...prev,
        [lead.id]: err instanceof Error ? err.message : formatErrorMessage(err),
      }));
    } finally {
      setSavingLeadId(null);
    }
  };

  // ============================================================================
  // Tab 2 Handlers
  // ============================================================================

  const handleCsvFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    setCsvFileName(file.name);
    const text = await file.text();
    setCsvText(text);
    setSheetOrCsvMode('CSV');
    if (!sourceName.trim()) {
      setSourceName(file.name.replace(/\.csv$/i, ''));
    }
  };

  const registerAndSyncSource = async (params: {
    readonly sourceType: DealerCatalogSourceType;
    readonly fallbackName: string;
    readonly sourceUrl?: string;
    readonly csvText?: string;
    readonly whatsappText?: string;
    readonly useAi?: boolean;
  }) => {
    if (!consentAccepted) {
      setSyncError('Explicit dealer consent must be accepted before registering or syncing a catalog source.');
      return;
    }
    setSyncBusy(true);
    setSyncError(null);
    setSyncNotice(null);
    setLastSyncResponse(null);
    try {
      const created = await createPartnerCatalogSource({
        name: sourceName.trim() || params.fallbackName,
        sourceType: params.sourceType,
        consentAccepted: true,
        syncIntervalHours,
        ...(params.sourceUrl ? { sourceUrl: params.sourceUrl.trim() } : {}),
        ...(linkedLeadId ? { dealerLeadId: linkedLeadId } : {}),
      });

      if (params.sourceType === 'API_PUSH') {
        setCreatedApiSourceId(created.id);
        setSyncNotice(
          `Registered Partner Push API source "${created.name}" (${created.id}). Use the snippet below to push inventory.`,
        );
        await loadSources();
        return;
      }

      const syncRes = await syncPartnerCatalogSource(created.id, {
        ...(params.csvText ? { csvText: params.csvText } : {}),
        ...(params.whatsappText ? { whatsappText: params.whatsappText } : {}),
        ...(params.useAi !== undefined ? { useAi: params.useAi } : {}),
        publishImmediately,
      });
      setLastSyncResponse(syncRes);
      setSyncNotice(
        `Source "${created.name}" synced: ${syncRes.createdCount} created, ${syncRes.updatedCount} updated, ${syncRes.autoSoldCount} auto-marked sold.`,
      );
      await loadSources();
    } catch (err) {
      setSyncError(formatErrorMessage(err));
    } finally {
      setSyncBusy(false);
    }
  };

  const handleChannelASync = async () => {
    if (sheetOrCsvMode === 'GOOGLE_SHEET') {
      if (!googleSheetUrl.trim()) {
        setSyncError('Please paste a shared Google Sheet URL.');
        return;
      }
      await registerAndSyncSource({
        sourceType: 'GOOGLE_SHEET',
        fallbackName: `${selectedDistrict} Showroom Google Sheet`,
        sourceUrl: googleSheetUrl.trim(),
        useAi: channelAUseAi,
      });
      return;
    }

    if (!csvText.trim()) {
      setSyncError('Please upload a .csv file or paste CSV inventory rows.');
      return;
    }
    await registerAndSyncSource({
      sourceType: 'CSV',
      fallbackName: csvFileName
        ? csvFileName.replace(/\.csv$/i, '')
        : `${selectedDistrict} Showroom CSV Catalog`,
      csvText,
      useAi: channelAUseAi,
    });
  };

  const handleParseWhatsappPreview = async () => {
    if (!whatsappText.trim()) {
      setSyncError('Paste WhatsApp stock messages, notes, or Excel rows first.');
      return;
    }
    setParsingWhatsapp(true);
    setSyncError(null);
    setSyncNotice(null);
    try {
      const res = await parseWhatsappCarStock(whatsappText, {
        useAi: whatsappUseAi,
        formatHint: 'AUTO',
        defaultLocality: selectedDistrict,
      });
      setParsedWhatsappItems(res.items ?? []);
      setParsedWhatsappEngine(res.engine ?? 'deterministic_fallback');
      setParsedWhatsappWarnings(res.warnings ?? []);
      setSyncNotice(
        `Organized ${res.items?.length ?? 0} vehicle(s) using ${
          res.engine === 'ai_gemini' ? 'Gemini AI' : 'Fast Deterministic Parser'
        }.`,
      );
    } catch (err) {
      setSyncError(formatErrorMessage(err));
    } finally {
      setParsingWhatsapp(false);
    }
  };

  const handleSyncWhatsappToSellOx = async () => {
    if (!whatsappText.trim()) {
      setSyncError('Paste WhatsApp stock messages, notes, or Excel rows before syncing.');
      return;
    }
    await registerAndSyncSource({
      sourceType: 'WHATSAPP_BATCH',
      fallbackName: `${selectedDistrict} WhatsApp Stock Batch`,
      whatsappText,
      useAi: whatsappUseAi,
    });
  };

  const handleChannelCSync = async () => {
    if (!websiteFeedUrl.trim()) {
      setSyncError('Enter the showroom’s own first-party website URL.');
      return;
    }
    await registerAndSyncSource({
      sourceType: 'OWN_WEBSITE_FEED',
      fallbackName: `${selectedDistrict} First-Party Website Feed`,
      sourceUrl: websiteFeedUrl.trim(),
    });
  };

  const handleRegisterApiPushSource = async () => {
    await registerAndSyncSource({
      sourceType: 'API_PUSH',
      fallbackName: `${selectedDistrict} DMS / REST Push Feed`,
    });
  };

  // ============================================================================
  // Tab 3 Handlers
  // ============================================================================

  const handleRunSourceSyncNow = async (source: DealerCatalogSourceDto) => {
    setSyncingSourceId(source.id);
    setSourcesError(null);
    setHealthBanner(null);
    try {
      const res = await syncPartnerCatalogSource(source.id, {
        publishImmediately: true,
      });
      setHealthBanner(
        `Synced "${source.name}": ${res.createdCount} created · ${res.updatedCount} updated · ${res.autoSoldCount} auto-marked sold · ${res.skippedCount} skipped.`,
      );
      await loadSources();
    } catch (err) {
      setSourcesError(formatErrorMessage(err));
    } finally {
      setSyncingSourceId(null);
    }
  };

  // ============================================================================
  // Channel D Snippets
  // ============================================================================

  const activeApiSourceId = useMemo(() => {
    if (createdApiSourceId) {
      return createdApiSourceId;
    }
    const existingApi = sources.find((s) => s.sourceType === 'API_PUSH');
    return existingApi?.id ?? '<YOUR_SOURCE_ID>';
  }, [createdApiSourceId, sources]);

  const apiBaseOrigin = useMemo(() => {
    const base = resolveConsumerApiBaseUrl();
    return base || 'https://api.onwaymarket.in';
  }, []);

  const dmsPushPayloadJson = useMemo(
    () =>
      JSON.stringify(
        {
          publishImmediately: true,
          items: [
            {
              externalSku: 'TV-TSR-2022-BALENO-01',
              title: '2022 Maruti Suzuki Baleno Alpha AGS Petrol',
              brand: 'Maruti Suzuki',
              model: 'Baleno',
              year: 2022,
              fuelType: 'PETROL',
              transmission: 'AUTOMATIC',
              odometerKm: 24500,
              priceInr: 795000,
              locality: 'Thrissur East Fort',
              registrationCode: 'KL-08',
              imageUrls: ['https://cdn.showroom-domain.in/cars/baleno-01.jpg'],
            },
          ],
        },
        null,
        2,
      ),
    [],
  );

  const dmsCurlSnippet = useMemo(() => {
    const escapedJson = dmsPushPayloadJson.replace(/'/g, "'\\''");
    return `curl -X POST "${apiBaseOrigin}/v1/partners/sources/${activeApiSourceId}/sync" \\\n  -H "Authorization: Bearer <PARTNER_ACCESS_TOKEN>" \\\n  -H "Content-Type: application/json" \\\n  -d '${escapedJson}'`;
  }, [activeApiSourceId, apiBaseOrigin, dmsPushPayloadJson]);

  const copyToClipboard = async (kind: 'json' | 'curl', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSnippet(kind);
      setTimeout(() => setCopiedSnippet(null), 2000);
    } catch {
      setSyncError('Could not access clipboard. Please select and copy manually.');
    }
  };

  // ============================================================================
  // Render
  // ============================================================================

  return (
    <div
      className="sx-info-page sx-info-partners"
      style={{
        maxWidth: '1240px',
        margin: '0 auto',
        padding: '24px 18px 64px',
        color: 'var(--sx-ink)',
      }}
    >
      {/* Executive Header */}
      <header
        className="sx-info-intro"
        style={{
          ...cardStyle,
          marginBottom: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          background:
            'linear-gradient(135deg, var(--sx-surface) 0%, var(--sx-surface-elevated) 100%)',
        }}
      >
        <div
          className="sx-desktop-only"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '5px 12px',
              borderRadius: '999px',
              backgroundColor: 'var(--sx-brand-soft)',
              border: '1px solid var(--sx-brand-border)',
              color: 'var(--sx-brand)',
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '0.01em',
            }}
          >
            partners.onwaymarket.in · Dealer Discovery &amp; Authorized Catalog Sync
          </span>

          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '5px 12px',
              borderRadius: '999px',
              backgroundColor: 'var(--sx-trust-soft)',
              border: '1px solid var(--sx-trust-border)',
              color: 'var(--sx-trust)',
              fontSize: '12px',
              fontWeight: 700,
            }}
          >
            ✓ Consent-First · OpenStreetMap ODbL · robots.txt Enforced
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: '14px',
          }}
        >
          <div>
            <h1
              style={{
                margin: 0,
                fontSize: '24px',
                fontWeight: 800,
                letterSpacing: '-0.02em',
                color: 'var(--sx-ink)',
              }}
            >
              Legal Dealer Discovery &amp; Authorized Catalog Sync Portal
            </h1>
            <p
              style={{
                margin: '6px 0 0',
                fontSize: '14px',
                color: 'var(--sx-ink-secondary)',
                maxWidth: '760px',
                lineHeight: 1.5,
              }}
            >
              Discover Kerala used-car showrooms via OpenStreetMap, manage B2B dealer outreach
              with bilingual WhatsApp invitations, and sync consented vehicle catalogs with
              automated sold-inventory reconciliation.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <Link
              href="/broker"
              style={{
                ...secondaryButtonStyle,
                textDecoration: 'none',
              }}
            >
              Broker Pro Portal ↗
            </Link>
          </div>
        </div>

        {/* KPI Strip */}
        <div
          className="sx-info-kpis"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '10px',
            marginTop: '4px',
          }}
        >
          <div
            style={{
              padding: '12px 14px',
              borderRadius: '10px',
              backgroundColor: 'var(--sx-surface)',
              border: '1px solid var(--sx-border-subtle)',
            }}
          >
            <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--sx-ink-muted)', textTransform: 'uppercase' }}>
              Showroom CRM Leads
            </div>
            <div className="sx-tabular" style={{ fontSize: '22px', fontWeight: 800, marginTop: '4px' }}>
              {totalLeadsCount}
            </div>
          </div>

          <div
            style={{
              padding: '12px 14px',
              borderRadius: '10px',
              backgroundColor: 'var(--sx-surface)',
              border: '1px solid var(--sx-border-subtle)',
            }}
          >
            <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--sx-ink-muted)', textTransform: 'uppercase' }}>
              Consented / Live Syncing
            </div>
            <div
              className="sx-tabular"
              style={{ fontSize: '22px', fontWeight: 800, marginTop: '4px', color: 'var(--sx-trust)' }}
            >
              {consentedOrLiveCount}
            </div>
          </div>

          <div
            style={{
              padding: '12px 14px',
              borderRadius: '10px',
              backgroundColor: 'var(--sx-surface)',
              border: '1px solid var(--sx-border-subtle)',
            }}
          >
            <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--sx-ink-muted)', textTransform: 'uppercase' }}>
              Registered Catalog Sources
            </div>
            <div className="sx-tabular" style={{ fontSize: '22px', fontWeight: 800, marginTop: '4px' }}>
              {sources.length}
            </div>
          </div>

          <div
            style={{
              padding: '12px 14px',
              borderRadius: '10px',
              backgroundColor: 'var(--sx-surface)',
              border: '1px solid var(--sx-border-subtle)',
            }}
          >
            <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--sx-ink-muted)', textTransform: 'uppercase' }}>
              Active Synced Cars
            </div>
            <div
              className="sx-tabular"
              style={{ fontSize: '22px', fontWeight: 800, marginTop: '4px', color: 'var(--sx-brand)' }}
            >
              {totalActiveSyncedCars}
            </div>
          </div>
        </div>
      </header>

      {/* Sign-In Notice */}
      {!session && (
        <div
          style={{
            ...cardStyle,
            marginBottom: '18px',
            backgroundColor: 'var(--sx-gold-soft)',
            borderColor: 'var(--sx-gold-border)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div>
            <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--sx-gold)' }}>
              {t('errorUnauthorized')}
            </div>
            <div style={{ fontSize: '13px', color: 'var(--sx-ink-secondary)', marginTop: '2px' }}>
              Sign in with your Sell-Ox Partner / Admin account to run OpenStreetMap discovery,
              manage CRM stages, and sync authorized showroom feeds.
            </div>
          </div>
          <Link
            href="/login?from=/partners"
            style={{
              ...primaryButtonStyle,
              textDecoration: 'none',
            }}
          >
            {t('actionSignIn')} →
          </Link>
        </div>
      )}

      {/* 3-Tab Switcher */}
      <nav
        aria-label="Partner portal sections"
        className="sx-info-chip-row sx-info-partner-tabs"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '8px',
          marginBottom: '18px',
          borderBottom: '1px solid var(--sx-border)',
          paddingBottom: '12px',
        }}
      >
        {(
          [
            {
              key: 'discovery',
              label: '1. Kerala District Discovery & B2B CRM',
              badge: totalLeadsCount,
            },
            {
              key: 'sync',
              label: '2. Consented Catalog Sync Manager',
              badge: '4 Channels',
            },
            {
              key: 'health',
              label: '3. Sync Health & Auto-Sold Monitor',
              badge: sources.length,
            },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              aria-pressed={isActive}
              onClick={() => setActiveTab(tab.key)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 16px',
                borderRadius: '10px',
                border: isActive
                  ? '1px solid var(--sx-brand)'
                  : '1px solid var(--sx-border)',
                backgroundColor: isActive ? 'var(--sx-brand)' : 'var(--sx-surface)',
                color: isActive ? '#FFFFFF' : 'var(--sx-ink)',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <span>{tab.label}</span>
              <span
                className="sx-tabular"
                style={{
                  fontSize: '11px',
                  padding: '2px 7px',
                  borderRadius: '999px',
                  backgroundColor: isActive
                    ? 'rgba(255, 255, 255, 0.22)'
                    : 'var(--sx-surface-elevated)',
                  color: isActive ? '#FFFFFF' : 'var(--sx-ink-secondary)',
                }}
              >
                {tab.badge}
              </span>
            </button>
          );
        })}
      </nav>

      {/* ==================================================================== */}
      {/* TAB 1 — Kerala District Discovery & B2B CRM                          */}
      {/* ==================================================================== */}
      {activeTab === 'discovery' && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Discovery Controls Card */}
          <div style={cardStyle}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
                gap: '14px',
              }}
            >
              <div
                className="sx-info-stack"
                style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: '12px' }}
              >
                <div style={{ minWidth: '220px' }}>
                  <label
                    htmlFor="kerala-district-select"
                    style={{
                      display: 'block',
                      fontSize: '12px',
                      fontWeight: 700,
                      color: 'var(--sx-ink-secondary)',
                      marginBottom: '6px',
                    }}
                  >
                    Kerala District (14 Districts)
                  </label>
                  <select
                    id="kerala-district-select"
                    value={selectedDistrict}
                    onChange={(e) => setSelectedDistrict(e.target.value)}
                    style={inputStyle}
                  >
                    {KERALA_DISTRICTS.map((dist) => (
                      <option key={dist} value={dist}>
                        {dist}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => void handleDiscoverShowrooms()}
                  disabled={discovering || !session}
                  style={{
                    ...primaryButtonStyle,
                    opacity: discovering || !session ? 0.65 : 1,
                    cursor: discovering || !session ? 'not-allowed' : 'pointer',
                  }}
                >
                  {discovering
                    ? `Discovering in ${selectedDistrict}...`
                    : '🔍 Discover Showrooms (OpenStreetMap)'}
                </button>
              </div>

              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  fontSize: '13px',
                  color: 'var(--sx-ink-secondary)',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={filterByDistrict}
                  onChange={(e) => setFilterByDistrict(e.target.checked)}
                />
                Filter CRM table by {selectedDistrict}
              </label>
            </div>

            {/* Live Discovery Summary */}
            {discoverResult && (
              <div
                style={{
                  marginTop: '14px',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--sx-trust-soft)',
                  border: '1px solid var(--sx-trust-border)',
                  color: 'var(--sx-trust)',
                  fontSize: '13px',
                  fontWeight: 600,
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '16px',
                }}
              >
                <span>District: {discoverResult.district}</span>
                <span className="sx-tabular">Discovered: {discoverResult.discoveredCount}</span>
                <span className="sx-tabular">Created: {discoverResult.createdCount}</span>
                <span className="sx-tabular">Updated: {discoverResult.updatedCount}</span>
              </div>
            )}

            {leadFeedback && !discoverResult && (
              <div
                style={{
                  marginTop: '12px',
                  padding: '9px 12px',
                  borderRadius: '9px',
                  backgroundColor: 'var(--sx-fp-great-deal-soft)',
                  color: 'var(--sx-fp-great-deal)',
                  fontSize: '13px',
                  fontWeight: 600,
                }}
              >
                {leadFeedback}
              </div>
            )}

            {leadsError && (
              <div
                style={{
                  marginTop: '12px',
                  padding: '10px 12px',
                  borderRadius: '9px',
                  backgroundColor: 'var(--sx-danger-soft)',
                  color: 'var(--sx-danger)',
                  fontSize: '13px',
                  fontWeight: 600,
                }}
              >
                {leadsError}
              </div>
            )}
          </div>

          {/* Stage Filters & Search */}
          <div style={cardStyle}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                marginBottom: '14px',
              }}
            >
              <div
                className="sx-info-chip-row"
                style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}
              >
                {STAGE_FILTER_OPTIONS.map((stage) => {
                  const isSelected = stageFilter === stage;
                  const count =
                    stage === 'ALL' ? totalLeadsCount : (leadSummary[stage] ?? 0);
                  return (
                    <button
                      key={stage}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setStageFilter(stage)}
                      style={{
                        padding: '6px 11px',
                        borderRadius: '999px',
                        border: isSelected
                          ? '1px solid var(--sx-brand)'
                          : '1px solid var(--sx-border)',
                        backgroundColor: isSelected
                          ? 'var(--sx-brand-soft)'
                          : 'var(--sx-surface-subtle)',
                        color: isSelected ? 'var(--sx-brand)' : 'var(--sx-ink-secondary)',
                        fontSize: '12px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {stage === 'ALL' ? t('agentActionsAll') : stage} ({count})
                    </button>
                  );
                })}
              </div>

              <div
                className="sx-info-search-row"
                style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: '260px', flex: '0 1 340px' }}
              >
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search showroom name, locality, phone..."
                  style={inputStyle}
                />
                <button
                  type="button"
                  onClick={() => void loadLeads()}
                  disabled={leadsLoading}
                  style={secondaryButtonStyle}
                >
                  {leadsLoading ? '...' : t('agentActionsRefresh')}
                </button>
              </div>
            </div>

            {/* Showroom CRM Table */}
            <div style={{ overflowX: 'auto' }}>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: '13px',
                  minWidth: '880px',
                }}
              >
                <thead>
                  <tr
                    style={{
                      textAlign: 'left',
                      borderBottom: '1px solid var(--sx-border)',
                      color: 'var(--sx-ink-muted)',
                      fontSize: '11px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                    }}
                  >
                    <th style={{ padding: '10px 8px' }}>Showroom</th>
                    <th style={{ padding: '10px 8px' }}>{t('compareRowLocality')}</th>
                    <th style={{ padding: '10px 8px' }}>Phone &amp; Website</th>
                    <th style={{ padding: '10px 8px' }}>Stage</th>
                    <th style={{ padding: '10px 8px' }}>CRM Notes</th>
                    <th style={{ padding: '10px 8px' }}>Outreach</th>
                  </tr>
                </thead>
                <tbody>
                  {leadsLoading && leads.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ padding: '24px 8px', textAlign: 'center', color: 'var(--sx-ink-muted)' }}>
                        {t('statusLoading')}
                      </td>
                    </tr>
                  ) : leads.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ padding: '28px 8px', textAlign: 'center', color: 'var(--sx-ink-muted)' }}>
                        No showroom leads match the current filters. Click{' '}
                        <strong>🔍 Discover Showrooms (OpenStreetMap)</strong> above to populate{' '}
                        {selectedDistrict}.
                      </td>
                    </tr>
                  ) : (
                    leads.map((lead) => {
                      const isSaving = savingLeadId === lead.id;
                      const draftNote = noteDrafts[lead.id] ?? lead.notes ?? '';
                      const draftPhone = phoneDrafts[lead.id] ?? lead.phone ?? '';
                      const phoneChanged = draftPhone.trim() !== (lead.phone ?? '');
                      const phoneError = phoneErrors[lead.id];
                      return (
                        <tr
                          key={lead.id}
                          style={{
                            borderBottom: '1px solid var(--sx-border-subtle)',
                            verticalAlign: 'top',
                          }}
                        >
                          <td style={{ padding: '12px 8px', minWidth: '180px' }}>
                            <div style={{ fontWeight: 700, color: 'var(--sx-ink)' }}>
                              {lead.name}
                            </div>
                            <div
                              style={{
                                marginTop: '4px',
                                display: 'flex',
                                flexWrap: 'wrap',
                                gap: '6px',
                                alignItems: 'center',
                                fontSize: '11px',
                                color: 'var(--sx-ink-muted)',
                              }}
                            >
                              <span>{lead.district}</span>
                              <span>·</span>
                              <span>{lead.source}</span>
                              {lead.lat !== null && lead.lng !== null && (
                                <a
                                  href={`https://www.openstreetmap.org/?mlat=${lead.lat}&mlon=${lead.lng}#map=16/${lead.lat}/${lead.lng}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{ color: 'var(--sx-brand)', textDecoration: 'none' }}
                                >
                                  OSM Map ↗
                                </a>
                              )}
                            </div>
                          </td>

                          <td style={{ padding: '12px 8px', maxWidth: '220px' }}>
                            <div style={{ fontWeight: 600, color: 'var(--sx-ink)' }}>
                              {lead.locality || '—'}
                            </div>
                            {lead.address && (
                              <div
                                style={{
                                  fontSize: '12px',
                                  color: 'var(--sx-ink-muted)',
                                  marginTop: '2px',
                                  lineHeight: 1.4,
                                }}
                              >
                                {lead.address}
                              </div>
                            )}
                          </td>

                          <td style={{ padding: '12px 8px', minWidth: '215px' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                              {lead.phone ? (
                                <a
                                  href={`tel:${lead.phone}`}
                                  className="sx-tabular"
                                  style={{
                                    color: 'var(--sx-ink)',
                                    fontWeight: 600,
                                    textDecoration: 'none',
                                  }}
                                >
                                  📞 {lead.phone}
                                </a>
                              ) : null}
                              <form
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  void handleSavePhone(lead);
                                }}
                                style={{ display: 'flex', gap: '6px' }}
                              >
                                <input
                                  type="tel"
                                  aria-label={`Phone number for ${lead.name}`}
                                  aria-invalid={phoneError !== undefined}
                                  value={draftPhone}
                                  maxLength={40}
                                  onChange={(e) => handlePhoneDraftChange(lead.id, e.target.value)}
                                  placeholder="Add phone number"
                                  style={{ ...inputStyle, padding: '6px 9px', fontSize: '12px' }}
                                />
                                <button
                                  type="submit"
                                  disabled={isSaving || !phoneChanged}
                                  style={{
                                    ...secondaryButtonStyle,
                                    padding: '6px 10px',
                                    fontSize: '12px',
                                    opacity: phoneChanged ? 1 : 0.5,
                                  }}
                                >
                                  {isSaving ? '...' : t('actionSave')}
                                </button>
                              </form>
                              {phoneError && (
                                <span role="alert" style={{ color: 'var(--sx-danger)', fontSize: '12px' }}>
                                  {phoneError}
                                </span>
                              )}

                              {lead.websiteUrl ? (
                                <a
                                  href={
                                    lead.websiteUrl.startsWith('http')
                                      ? lead.websiteUrl
                                      : `https://${lead.websiteUrl}`
                                  }
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{
                                    color: 'var(--sx-brand)',
                                    fontSize: '12px',
                                    textDecoration: 'none',
                                    wordBreak: 'break-all',
                                  }}
                                >
                                  🌐 Website ↗
                                </a>
                              ) : (
                                <span style={{ color: 'var(--sx-ink-muted)', fontSize: '12px' }}>
                                  No website
                                </span>
                              )}
                            </div>
                          </td>

                          <td style={{ padding: '12px 8px', minWidth: '150px' }}>
                            <select
                              aria-label={`Stage for ${lead.name}`}
                              value={lead.stage}
                              disabled={isSaving}
                              onChange={(e) => void handleStageChange(lead.id, e.target.value)}
                              style={{
                                ...inputStyle,
                                ...getStageBadgeStyle(lead.stage),
                                fontWeight: 700,
                                fontSize: '12px',
                                padding: '6px 8px',
                              }}
                            >
                              {LEAD_STAGES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </td>

                          <td style={{ padding: '12px 8px', minWidth: '210px' }}>
                            <div style={{ display: 'flex', gap: '6px' }}>
                              <input
                                type="text"
                                value={draftNote}
                                onChange={(e) =>
                                  setNoteDrafts((prev) => ({
                                    ...prev,
                                    [lead.id]: e.target.value,
                                  }))
                                }
                                placeholder="Add call/consent notes..."
                                style={{ ...inputStyle, padding: '6px 9px', fontSize: '12px' }}
                              />
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => void handleSaveNotes(lead)}
                                style={{
                                  ...secondaryButtonStyle,
                                  padding: '6px 10px',
                                  fontSize: '12px',
                                }}
                              >
                                {isSaving ? '...' : t('actionSave')}
                              </button>
                            </div>
                          </td>

                          <td style={{ padding: '12px 8px', minWidth: '185px' }}>
                            <a
                              href={buildWhatsappPitchUrl(lead)}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '6px',
                                padding: '7px 12px',
                                borderRadius: '8px',
                                backgroundColor: '#15803D',
                                color: '#FFFFFF',
                                fontSize: '12px',
                                fontWeight: 700,
                                textDecoration: 'none',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              💬 WhatsApp Pitch (EN + ML)
                            </a>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* ==================================================================== */}
      {/* TAB 2 — Consented Catalog Sync Manager (4 Legal Channels)            */}
      {/* ==================================================================== */}
      {activeTab === 'sync' && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Mandatory Explicit Dealer Consent & Shared Source Config */}
          <div style={cardStyle}>
            <h2 style={{ margin: '0 0 12px', fontSize: '16px', fontWeight: 800 }}>
              Dealer Authorization &amp; Sync Configuration
            </h2>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: '12px',
                marginBottom: '14px',
              }}
            >
              <div>
                <label
                  htmlFor="partner-source-name"
                  style={{
                    display: 'block',
                    fontSize: '12px',
                    fontWeight: 700,
                    color: 'var(--sx-ink-secondary)',
                    marginBottom: '5px',
                  }}
                >
                  Showroom / Feed Name
                </label>
                <input
                  id="partner-source-name"
                  type="text"
                  value={sourceName}
                  onChange={(e) => setSourceName(e.target.value)}
                  placeholder="e.g., Popular True Value Thrissur"
                  style={inputStyle}
                />
              </div>

              <div>
                <label
                  htmlFor="partner-linked-lead"
                  style={{
                    display: 'block',
                    fontSize: '12px',
                    fontWeight: 700,
                    color: 'var(--sx-ink-secondary)',
                    marginBottom: '5px',
                  }}
                >
                  Link CRM Showroom Lead (Optional)
                </label>
                <select
                  id="partner-linked-lead"
                  value={linkedLeadId}
                  onChange={(e) => setLinkedLeadId(e.target.value)}
                  style={inputStyle}
                >
                  <option value="">None (Direct Partner Account)</option>
                  {leads.map((lead) => (
                    <option key={lead.id} value={lead.id}>
                      {lead.name} ({lead.district})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="partner-sync-interval"
                  style={{
                    display: 'block',
                    fontSize: '12px',
                    fontWeight: 700,
                    color: 'var(--sx-ink-secondary)',
                    marginBottom: '5px',
                  }}
                >
                  Auto-Sync Interval
                </label>
                <select
                  id="partner-sync-interval"
                  value={syncIntervalHours}
                  onChange={(e) => setSyncIntervalHours(Number(e.target.value))}
                  style={inputStyle}
                >
                  <option value={6}>Every 6 hours</option>
                  <option value={12}>Every 12 hours</option>
                  <option value={24}>Every 24 hours</option>
                  <option value={48}>Every 48 hours</option>
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: '6px' }}>
                <label
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    fontSize: '13px',
                    fontWeight: 600,
                    color: 'var(--sx-ink)',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={publishImmediately}
                    onChange={(e) => setPublishImmediately(e.target.checked)}
                  />
                  Publish listings immediately on sync
                </label>
              </div>
            </div>

            {/* Mandatory Explicit Dealer Consent Box */}
            <label
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '10px',
                padding: '12px 14px',
                borderRadius: '10px',
                border: consentAccepted
                  ? '1px solid var(--sx-trust-border)'
                  : '1px solid var(--sx-gold-border)',
                backgroundColor: consentAccepted
                  ? 'var(--sx-trust-soft)'
                  : 'var(--sx-gold-soft)',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                style={{ marginTop: '3px', width: '16px', height: '16px', flexShrink: 0 }}
              />
              <div>
                <div
                  style={{
                    fontSize: '12px',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    color: consentAccepted ? 'var(--sx-trust)' : 'var(--sx-gold)',
                    marginBottom: '2px',
                  }}
                >
                  Mandatory Explicit Dealer Consent
                </div>
                <div style={{ fontSize: '13px', color: 'var(--sx-ink)', lineHeight: 1.45 }}>
                  &ldquo;{CONSENT_DECLARATION_TEXT}&rdquo;
                </div>
              </div>
            </label>
          </div>

          {/* 4 Legal Channels Selector */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '10px',
            }}
          >
            {(
              [
                {
                  key: 'sheet_csv',
                  code: 'Channel A',
                  title: 'Google Sheets / CSV Live Sync',
                  desc: 'Shared Sheet URL or CSV file upload',
                },
                {
                  key: 'whatsapp',
                  code: 'Channel B',
                  title: 'WhatsApp / Disordered Stock Paste',
                  desc: 'AI Smart Organizer for messy notes & Excel rows',
                },
                {
                  key: 'website',
                  code: 'Channel C',
                  title: "Dealer's Own Website Feed",
                  desc: 'First-party robots.txt & JSON-LD only',
                },
                {
                  key: 'api_push',
                  code: 'Channel D',
                  title: 'Partner REST / DMS Push API',
                  desc: 'True Value & multi-branch JSON push',
                },
              ] as const
            ).map((ch) => {
              const selected = activeChannel === ch.key;
              return (
                <button
                  key={ch.key}
                  type="button"
                  onClick={() => {
                    setActiveChannel(ch.key);
                    setSyncError(null);
                  }}
                  style={{
                    textAlign: 'left',
                    padding: '14px 16px',
                    borderRadius: '12px',
                    border: selected
                      ? '2px solid var(--sx-brand)'
                      : '1px solid var(--sx-border)',
                    backgroundColor: selected
                      ? 'var(--sx-brand-soft)'
                      : 'var(--sx-surface)',
                    cursor: 'pointer',
                  }}
                >
                  <div
                    style={{
                      fontSize: '11px',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      color: selected ? 'var(--sx-brand)' : 'var(--sx-ink-muted)',
                    }}
                  >
                    {ch.code}
                  </div>
                  <div
                    style={{
                      fontSize: '14px',
                      fontWeight: 700,
                      color: 'var(--sx-ink)',
                      marginTop: '3px',
                    }}
                  >
                    {ch.title}
                  </div>
                  <div
                    style={{
                      fontSize: '12px',
                      color: 'var(--sx-ink-secondary)',
                      marginTop: '2px',
                    }}
                  >
                    {ch.desc}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Feedback / Error Banners */}
          {syncError && (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                backgroundColor: 'var(--sx-danger-soft)',
                border: '1px solid var(--sx-danger)',
                color: 'var(--sx-danger)',
                fontSize: '13px',
                fontWeight: 600,
              }}
            >
              {syncError}
            </div>
          )}

          {syncNotice && (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                backgroundColor: 'var(--sx-fp-great-deal-soft)',
                border: '1px solid var(--sx-trust-border)',
                color: 'var(--sx-fp-great-deal)',
                fontSize: '13px',
                fontWeight: 600,
              }}
            >
              {syncNotice}
            </div>
          )}

          {/* Active Channel Workspace */}
          {activeChannel === 'sheet_csv' && (
            <div style={cardStyle}>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  marginBottom: '14px',
                }}
              >
                <div>
                  <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>
                    Channel A — Google Sheets / CSV Live Sync
                  </h3>
                  <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--sx-ink-secondary)' }}>
                    Connect a dealer&apos;s published Google Sheet URL for recurring sync, or upload
                    a CSV export directly.
                  </p>
                </div>

                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={() => setSheetOrCsvMode('GOOGLE_SHEET')}
                    style={{
                      ...secondaryButtonStyle,
                      backgroundColor:
                        sheetOrCsvMode === 'GOOGLE_SHEET'
                          ? 'var(--sx-brand-soft)'
                          : 'var(--sx-surface-elevated)',
                      borderColor:
                        sheetOrCsvMode === 'GOOGLE_SHEET'
                          ? 'var(--sx-brand)'
                          : 'var(--sx-border)',
                      color:
                        sheetOrCsvMode === 'GOOGLE_SHEET'
                          ? 'var(--sx-brand)'
                          : 'var(--sx-ink)',
                    }}
                  >
                    Google Sheet URL
                  </button>
                  <button
                    type="button"
                    onClick={() => setSheetOrCsvMode('CSV')}
                    style={{
                      ...secondaryButtonStyle,
                      backgroundColor:
                        sheetOrCsvMode === 'CSV'
                          ? 'var(--sx-brand-soft)'
                          : 'var(--sx-surface-elevated)',
                      borderColor:
                        sheetOrCsvMode === 'CSV' ? 'var(--sx-brand)' : 'var(--sx-border)',
                      color: sheetOrCsvMode === 'CSV' ? 'var(--sx-brand)' : 'var(--sx-ink)',
                    }}
                  >
                    CSV Upload / Paste
                  </button>
                </div>
              </div>

              {sheetOrCsvMode === 'GOOGLE_SHEET' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <label
                    htmlFor="google-sheet-url"
                    style={{ fontSize: '12px', fontWeight: 700, color: 'var(--sx-ink-secondary)' }}
                  >
                    Shared Google Sheet URL (CSV export or viewer link)
                  </label>
                  <input
                    id="google-sheet-url"
                    type="url"
                    value={googleSheetUrl}
                    onChange={(e) => setGoogleSheetUrl(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/.../edit?usp=sharing"
                    style={inputStyle}
                  />
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
                    <input
                      type="file"
                      accept=".csv,text/csv"
                      onChange={(e) => void handleCsvFileChange(e)}
                      style={{ fontSize: '13px' }}
                    />
                    {csvFileName && (
                      <span style={{ fontSize: '12px', color: 'var(--sx-trust)', fontWeight: 600 }}>
                        Loaded: {csvFileName}
                      </span>
                    )}
                  </div>
                  <textarea
                    rows={7}
                    value={csvText}
                    onChange={(e) => setCsvText(e.target.value)}
                    placeholder="sku,title,brand,model,year,fuelType,transmission,odometerKm,priceInr,locality,registrationCode"
                    style={{
                      ...inputStyle,
                      fontFamily: 'var(--sx-font-mono)',
                      fontSize: '12px',
                      resize: 'vertical',
                    }}
                  />
                </div>
              )}

              <div style={{ marginTop: '14px' }}>
                <label
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px 12px',
                    borderRadius: '9px',
                    border: channelAUseAi
                      ? '1px solid var(--sx-brand-border)'
                      : '1px solid var(--sx-border)',
                    backgroundColor: channelAUseAi
                      ? 'var(--sx-brand-soft)'
                      : 'var(--sx-surface-subtle)',
                    color: channelAUseAi ? 'var(--sx-brand)' : 'var(--sx-ink-secondary)',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={channelAUseAi}
                    onChange={(e) => setChannelAUseAi(e.target.checked)}
                    style={{ width: '15px', height: '15px' }}
                  />
                  <span>✨ Organize custom/disordered columns with AI</span>
                </label>
              </div>

              <div style={{ marginTop: '14px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  disabled={syncBusy || !consentAccepted || !session}
                  onClick={() => void handleChannelASync()}
                  style={{
                    ...primaryButtonStyle,
                    opacity: syncBusy || !consentAccepted || !session ? 0.6 : 1,
                    cursor: syncBusy || !consentAccepted || !session ? 'not-allowed' : 'pointer',
                  }}
                >
                  {syncBusy ? 'Registering & Syncing...' : 'Register & Sync Now'}
                </button>
                {!consentAccepted && (
                  <span style={{ fontSize: '12px', color: 'var(--sx-gold)', fontWeight: 600 }}>
                    Accept the Mandatory Dealer Consent checkbox above to enable sync.
                  </span>
                )}
              </div>
            </div>
          )}

          {activeChannel === 'whatsapp' && (
            <div style={cardStyle}>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  marginBottom: '12px',
                }}
              >
                <div>
                  <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>
                    Channel B — WhatsApp / Any Disordered Stock Paste (AI Smart Organizer)
                  </h3>
                  <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--sx-ink-secondary)' }}>
                    Paste messy WhatsApp forwards, English/Malayalam/Manglish notes, or copy-pasted
                    Excel rows — AI automatically extracts and normalizes vehicle attributes before
                    syncing to Sell-Ox.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setWhatsappText(SAMPLE_WHATSAPP_BROADCAST)}
                  style={secondaryButtonStyle}
                >
                  Load Sample Kerala Broadcast
                </button>
              </div>

              <textarea
                rows={7}
                value={whatsappText}
                onChange={(e) => setWhatsappText(e.target.value)}
                placeholder="Paste messy WhatsApp forwards, English/Malayalam/Manglish stock notes, or copy-pasted Excel rows (e.g., 2021 Swift ZXI+ KL-08 32000km ₹6.95L)..."
                style={{
                  ...inputStyle,
                  fontFamily: 'var(--sx-font-mono)',
                  fontSize: '12px',
                  resize: 'vertical',
                }}
              />

              <div
                style={{
                  marginTop: '12px',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <label
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '7px 12px',
                    borderRadius: '9px',
                    border: whatsappUseAi
                      ? '1px solid var(--sx-brand-border)'
                      : '1px solid var(--sx-border)',
                    backgroundColor: whatsappUseAi
                      ? 'var(--sx-brand-soft)'
                      : 'var(--sx-surface-subtle)',
                    color: whatsappUseAi ? 'var(--sx-brand)' : 'var(--sx-ink-secondary)',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={whatsappUseAi}
                    onChange={(e) => setWhatsappUseAi(e.target.checked)}
                    style={{ width: '15px', height: '15px' }}
                  />
                  <span>✨ Organize with AI</span>
                </label>

                <button
                  type="button"
                  disabled={parsingWhatsapp || !session}
                  onClick={() => void handleParseWhatsappPreview()}
                  style={{
                    ...secondaryButtonStyle,
                    opacity: parsingWhatsapp || !session ? 0.6 : 1,
                    ...(whatsappUseAi
                      ? {
                          borderColor: 'var(--sx-brand-border)',
                          color: 'var(--sx-brand)',
                        }
                      : {}),
                  }}
                >
                  {parsingWhatsapp
                    ? whatsappUseAi
                      ? 'Organizing with AI...'
                      : 'Parsing...'
                    : whatsappUseAi
                      ? '✨ Organize & Preview with AI'
                      : 'Parse Preview (Fast Regex)'}
                </button>

                <button
                  type="button"
                  disabled={syncBusy || !consentAccepted || !session}
                  onClick={() => void handleSyncWhatsappToSellOx()}
                  style={{
                    ...primaryButtonStyle,
                    opacity: syncBusy || !consentAccepted || !session ? 0.6 : 1,
                    cursor: syncBusy || !consentAccepted || !session ? 'not-allowed' : 'pointer',
                  }}
                >
                  {syncBusy ? 'Syncing to Sell-Ox...' : 'Sync to Sell-Ox'}
                </button>
              </div>

              {(parsedWhatsappItems.length > 0 || parsedWhatsappWarnings.length > 0) && (
                <div style={{ marginTop: '16px', overflowX: 'auto' }}>
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      marginBottom: '8px',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '12px',
                        fontWeight: 700,
                        color: 'var(--sx-ink-secondary)',
                      }}
                    >
                      Parsed Stock Preview ({parsedWhatsappItems.length} vehicles)
                    </div>

                    {parsedWhatsappEngine && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          padding: '4px 10px',
                          borderRadius: '999px',
                          fontSize: '11px',
                          fontWeight: 800,
                          ...(parsedWhatsappEngine === 'ai_gemini'
                            ? {
                                backgroundColor: 'var(--sx-brand-soft)',
                                color: 'var(--sx-brand)',
                                border: '1px solid var(--sx-brand-border)',
                              }
                            : {
                                backgroundColor: 'var(--sx-surface-elevated)',
                                color: 'var(--sx-ink-secondary)',
                                border: '1px solid var(--sx-border)',
                              }),
                        }}
                      >
                        {parsedWhatsappEngine === 'ai_gemini'
                          ? '✨ Organized by Gemini AI'
                          : '⚡ Fast Deterministic Parser'}
                      </span>
                    )}
                  </div>

                  {parsedWhatsappWarnings.length > 0 && (
                    <div
                      style={{
                        marginBottom: '10px',
                        padding: '9px 12px',
                        borderRadius: '9px',
                        backgroundColor: 'var(--sx-gold-soft)',
                        border: '1px solid var(--sx-gold-border)',
                        color: 'var(--sx-gold)',
                        fontSize: '12px',
                        fontWeight: 600,
                      }}
                    >
                      {parsedWhatsappWarnings.map((warning, idx) => (
                        <div key={`${warning}-${idx}`}>⚠️ {warning}</div>
                      ))}
                    </div>
                  )}

                  {parsedWhatsappItems.length > 0 && (
                  <table
                    style={{
                      width: '100%',
                      borderCollapse: 'collapse',
                      fontSize: '13px',
                      minWidth: '720px',
                    }}
                  >
                    <thead>
                      <tr
                        style={{
                          textAlign: 'left',
                          borderBottom: '1px solid var(--sx-border)',
                          color: 'var(--sx-ink-muted)',
                          fontSize: '11px',
                          textTransform: 'uppercase',
                        }}
                      >
                        <th style={{ padding: '8px 6px' }}>Brand</th>
                        <th style={{ padding: '8px 6px' }}>Model</th>
                        <th style={{ padding: '8px 6px' }}>Year</th>
                        <th style={{ padding: '8px 6px' }}>Fuel</th>
                        <th style={{ padding: '8px 6px' }}>KM</th>
                        <th style={{ padding: '8px 6px' }}>Reg</th>
                        <th style={{ padding: '8px 6px' }}>{t('compareRowPrice')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parsedWhatsappItems.map((item) => (
                        <tr
                          key={item.externalSku}
                          style={{ borderBottom: '1px solid var(--sx-border-subtle)' }}
                        >
                          <td style={{ padding: '9px 6px', fontWeight: 700 }}>
                            {item.brand || '—'}
                          </td>
                          <td style={{ padding: '9px 6px' }}>
                            <div>{item.model || item.title}</div>
                            {item.locality && (
                              <div style={{ fontSize: '11px', color: 'var(--sx-ink-muted)' }}>
                                {item.locality}
                              </div>
                            )}
                          </td>
                          <td className="sx-tabular" style={{ padding: '9px 6px' }}>
                            {item.year ?? '—'}
                          </td>
                          <td style={{ padding: '9px 6px' }}>
                            {item.fuelType || '—'}
                            {item.transmission ? ` · ${item.transmission}` : ''}
                          </td>
                          <td className="sx-tabular" style={{ padding: '9px 6px' }}>
                            {item.odometerKm !== undefined
                              ? `${item.odometerKm.toLocaleString('en-IN')} km`
                              : '—'}
                          </td>
                          <td
                            className="sx-tabular"
                            style={{ padding: '9px 6px', fontFamily: 'var(--sx-font-mono)' }}
                          >
                            {item.registrationCode || '—'}
                          </td>
                          <td
                            className="sx-tabular"
                            style={{ padding: '9px 6px', fontWeight: 800, color: 'var(--sx-brand)' }}
                          >
                            {formatInr(item.priceInr)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  )}
                </div>
              )}
            </div>
          )}

          {activeChannel === 'website' && (
            <div style={cardStyle}>
              <h3 style={{ margin: '0 0 6px', fontSize: '16px', fontWeight: 800 }}>
                Channel C — Dealer&apos;s Own First-Party Website Feed
              </h3>

              <div
                style={{
                  padding: '11px 14px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--sx-trust-soft)',
                  border: '1px solid var(--sx-trust-border)',
                  color: 'var(--sx-trust)',
                  fontSize: '13px',
                  lineHeight: 1.45,
                  marginBottom: '14px',
                }}
              >
                <strong>Compliance Guardrail:</strong> Strictly first-party showroom domains only;
                respects <code>robots.txt</code> &amp; Schema.org <code>Vehicle</code> JSON-LD;
                third-party classifieds are automatically blocked.
              </div>

              <label
                htmlFor="website-feed-url"
                style={{
                  display: 'block',
                  fontSize: '12px',
                  fontWeight: 700,
                  color: 'var(--sx-ink-secondary)',
                  marginBottom: '6px',
                }}
              >
                Showroom First-Party Inventory URL
              </label>
              <input
                id="website-feed-url"
                type="url"
                value={websiteFeedUrl}
                onChange={(e) => setWebsiteFeedUrl(e.target.value)}
                placeholder="https://www.yourshowroom.in/used-cars"
                style={inputStyle}
              />

              <div style={{ marginTop: '14px' }}>
                <button
                  type="button"
                  disabled={syncBusy || !consentAccepted || !session}
                  onClick={() => void handleChannelCSync()}
                  style={{
                    ...primaryButtonStyle,
                    opacity: syncBusy || !consentAccepted || !session ? 0.6 : 1,
                    cursor: syncBusy || !consentAccepted || !session ? 'not-allowed' : 'pointer',
                  }}
                >
                  {syncBusy ? 'Verifying & Syncing Feed...' : 'Register & Sync First-Party Feed'}
                </button>
              </div>
            </div>
          )}

          {activeChannel === 'api_push' && (
            <div style={cardStyle}>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  marginBottom: '12px',
                }}
              >
                <div>
                  <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>
                    Channel D — Partner REST / DMS Push API
                  </h3>
                  <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--sx-ink-secondary)' }}>
                    Built for True Value, multi-branch dealerships, and DMS integrations pushing
                    real-time stock updates directly to{' '}
                    <code>POST /v1/partners/sources/:id/sync</code>.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={syncBusy || !consentAccepted || !session}
                  onClick={() => void handleRegisterApiPushSource()}
                  style={{
                    ...primaryButtonStyle,
                    opacity: syncBusy || !consentAccepted || !session ? 0.6 : 1,
                    cursor: syncBusy || !consentAccepted || !session ? 'not-allowed' : 'pointer',
                  }}
                >
                  {syncBusy ? 'Creating Source...' : '+ Register API Push Source'}
                </button>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(320px, 100%), 1fr))',
                  gap: '14px',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '6px',
                    }}
                  >
                    <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--sx-ink-secondary)' }}>
                      JSON Request Body
                    </span>
                    <button
                      type="button"
                      onClick={() => void copyToClipboard('json', dmsPushPayloadJson)}
                      style={{ ...secondaryButtonStyle, padding: '4px 10px', fontSize: '11px' }}
                    >
                      {copiedSnippet === 'json' ? `✓ ${t('actionCopied')}` : `${t('actionCopy')} JSON`}
                    </button>
                  </div>
                  <pre
                    style={{
                      margin: 0,
                      padding: '12px',
                      borderRadius: '10px',
                      backgroundColor: 'var(--sx-surface-elevated)',
                      border: '1px solid var(--sx-border)',
                      fontFamily: 'var(--sx-font-mono)',
                      fontSize: '12px',
                      overflowX: 'auto',
                      lineHeight: 1.5,
                    }}
                  >
                    {dmsPushPayloadJson}
                  </pre>
                </div>

                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '6px',
                    }}
                  >
                    <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--sx-ink-secondary)' }}>
                      Ready-to-Run cURL Command
                    </span>
                    <button
                      type="button"
                      onClick={() => void copyToClipboard('curl', dmsCurlSnippet)}
                      style={{ ...secondaryButtonStyle, padding: '4px 10px', fontSize: '11px' }}
                    >
                      {copiedSnippet === 'curl' ? `✓ ${t('actionCopied')}` : `${t('actionCopy')} cURL`}
                    </button>
                  </div>
                  <pre
                    style={{
                      margin: 0,
                      padding: '12px',
                      borderRadius: '10px',
                      backgroundColor: 'var(--sx-surface-elevated)',
                      border: '1px solid var(--sx-border)',
                      fontFamily: 'var(--sx-font-mono)',
                      fontSize: '12px',
                      overflowX: 'auto',
                      lineHeight: 1.5,
                    }}
                  >
                    {dmsCurlSnippet}
                  </pre>
                </div>
              </div>
            </div>
          )}

          {/* Last Sync Result Breakdown */}
          {lastSyncResponse && (
            <div style={cardStyle}>
              <div style={{ fontSize: '14px', fontWeight: 800, marginBottom: '10px' }}>
                Latest Sync Diff Summary ({lastSyncResponse.sourceId})
              </div>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '12px',
                  fontSize: '13px',
                  fontWeight: 700,
                }}
              >
                <span className="sx-tabular" style={{ color: 'var(--sx-fp-great-deal)' }}>
                  Created: {lastSyncResponse.createdCount}
                </span>
                <span className="sx-tabular" style={{ color: 'var(--sx-fp-fair-price)' }}>
                  Updated: {lastSyncResponse.updatedCount}
                </span>
                <span className="sx-tabular" style={{ color: 'var(--sx-gold)' }}>
                  Auto-Marked Sold: {lastSyncResponse.autoSoldCount}
                </span>
                <span className="sx-tabular" style={{ color: 'var(--sx-ink-muted)' }}>
                  Skipped: {lastSyncResponse.skippedCount}
                </span>
              </div>
              {lastSyncResponse.errors.length > 0 && (
                <div style={{ marginTop: '10px', fontSize: '12px', color: 'var(--sx-danger)' }}>
                  <div style={{ fontWeight: 700, marginBottom: '4px' }}>
                    Row Warnings / Errors ({lastSyncResponse.errors.length}):
                  </div>
                  <ul style={{ margin: 0, paddingLeft: '18px' }}>
                    {lastSyncResponse.errors.map((errItem, idx) => (
                      <li key={`${errItem.sku}-${idx}`}>
                        <code>{errItem.sku}</code>: {errItem.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* ==================================================================== */}
      {/* TAB 3 — Sync Health & Auto-Sold Monitor                              */}
      {/* ==================================================================== */}
      {activeTab === 'health' && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={cardStyle}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                marginBottom: '14px',
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 800 }}>
                  Sync Health &amp; Auto-Sold Inventory Monitor
                </h2>
                <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--sx-ink-secondary)' }}>
                  Vehicles removed from a synced dealer source are automatically marked sold so
                  buyers never encounter stale showroom listings.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void loadSources()}
                disabled={sourcesLoading}
                style={secondaryButtonStyle}
              >
                {sourcesLoading ? t('statusLoading') : `↻ ${t('agentActionsRefresh')}`}
              </button>
            </div>

            {healthBanner && (
              <div
                style={{
                  marginBottom: '12px',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--sx-fp-great-deal-soft)',
                  border: '1px solid var(--sx-trust-border)',
                  color: 'var(--sx-fp-great-deal)',
                  fontSize: '13px',
                  fontWeight: 600,
                }}
              >
                {healthBanner}
              </div>
            )}

            {sourcesError && (
              <div
                style={{
                  marginBottom: '12px',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--sx-danger-soft)',
                  border: '1px solid var(--sx-danger)',
                  color: 'var(--sx-danger)',
                  fontSize: '13px',
                  fontWeight: 600,
                }}
              >
                {sourcesError}
              </div>
            )}

            <div style={{ overflowX: 'auto' }}>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: '13px',
                  minWidth: '860px',
                }}
              >
                <thead>
                  <tr
                    style={{
                      textAlign: 'left',
                      borderBottom: '1px solid var(--sx-border)',
                      color: 'var(--sx-ink-muted)',
                      fontSize: '11px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                    }}
                  >
                    <th style={{ padding: '10px 8px' }}>Catalog Source</th>
                    <th style={{ padding: '10px 8px' }}>Channel Type</th>
                    <th style={{ padding: '10px 8px' }}>Active Cars</th>
                    <th style={{ padding: '10px 8px' }}>Last Synced</th>
                    <th style={{ padding: '10px 8px' }}>Status</th>
                    <th style={{ padding: '10px 8px' }}>Last Diff Stats</th>
                    <th style={{ padding: '10px 8px' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {sourcesLoading && sources.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ padding: '24px 8px', textAlign: 'center', color: 'var(--sx-ink-muted)' }}>
                        {t('statusLoading')}
                      </td>
                    </tr>
                  ) : sources.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ padding: '28px 8px', textAlign: 'center', color: 'var(--sx-ink-muted)' }}>
                        No consented catalog sources registered yet. Switch to{' '}
                        <strong>2. Consented Catalog Sync Manager</strong> to connect your first
                        showroom feed.
                      </td>
                    </tr>
                  ) : (
                    sources.map((src) => {
                      const created = extractSummaryNumber(src.lastSyncSummary, [
                        'created',
                        'createdCount',
                      ]);
                      const updated = extractSummaryNumber(src.lastSyncSummary, [
                        'updated',
                        'updatedCount',
                      ]);
                      const autoMarkedSold = extractSummaryNumber(src.lastSyncSummary, [
                        'autoMarkedSold',
                        'autoSoldCount',
                      ]);
                      const isRowSyncing = syncingSourceId === src.id;

                      return (
                        <tr
                          key={src.id}
                          style={{
                            borderBottom: '1px solid var(--sx-border-subtle)',
                            verticalAlign: 'middle',
                          }}
                        >
                          <td style={{ padding: '12px 8px' }}>
                            <div style={{ fontWeight: 700, color: 'var(--sx-ink)' }}>
                              {src.name}
                            </div>
                            <div
                              style={{
                                fontSize: '11px',
                                color: 'var(--sx-ink-muted)',
                                marginTop: '2px',
                                wordBreak: 'break-all',
                              }}
                            >
                              {src.sourceUrl ? src.sourceUrl : `ID: ${src.id}`} · Every{' '}
                              {src.syncIntervalHours}h
                            </div>
                          </td>

                          <td style={{ padding: '12px 8px' }}>
                            <span
                              style={{
                                display: 'inline-block',
                                padding: '4px 9px',
                                borderRadius: '999px',
                                backgroundColor: 'var(--sx-brand-soft)',
                                border: '1px solid var(--sx-brand-border)',
                                color: 'var(--sx-brand)',
                                fontSize: '11px',
                                fontWeight: 700,
                              }}
                            >
                              {src.sourceType}
                            </span>
                          </td>

                          <td
                            className="sx-tabular"
                            style={{ padding: '12px 8px', fontWeight: 800, fontSize: '15px' }}
                          >
                            {src.activeCarsCount}
                          </td>

                          <td
                            className="sx-tabular"
                            style={{ padding: '12px 8px', color: 'var(--sx-ink-secondary)' }}
                          >
                            {formatDateTime(src.lastSyncedAt)}
                          </td>

                          <td style={{ padding: '12px 8px' }}>
                            <span
                              style={{
                                display: 'inline-block',
                                padding: '4px 9px',
                                borderRadius: '999px',
                                fontSize: '11px',
                                fontWeight: 700,
                                ...getSyncStatusStyle(src.lastSyncStatus),
                              }}
                            >
                              {src.lastSyncStatus || 'PENDING'}
                            </span>
                            {typeof src.lastSyncSummary?.['reason'] === 'string' && (
                              <div style={{ marginTop: '4px', fontSize: '12px', maxWidth: '260px' }}>
                                {src.lastSyncSummary['reason']}
                              </div>
                            )}
                          </td>

                          <td style={{ padding: '12px 8px' }}>
                            <div
                              className="sx-tabular"
                              style={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                gap: '8px',
                                fontSize: '12px',
                                fontWeight: 600,
                              }}
                            >
                              <span style={{ color: 'var(--sx-fp-great-deal)' }}>
                                +{created} created
                              </span>
                              <span style={{ color: 'var(--sx-fp-fair-price)' }}>
                                ~{updated} updated
                              </span>
                              <span style={{ color: 'var(--sx-gold)' }}>
                                ✓{autoMarkedSold} auto-sold
                              </span>
                            </div>
                          </td>

                          <td style={{ padding: '12px 8px' }}>
                            <button
                              type="button"
                              disabled={isRowSyncing || !session}
                              onClick={() => void handleRunSourceSyncNow(src)}
                              style={{
                                ...secondaryButtonStyle,
                                padding: '7px 12px',
                                fontSize: '12px',
                                opacity: isRowSyncing || !session ? 0.6 : 1,
                              }}
                            >
                              {isRowSyncing ? 'Syncing...' : '↻ Run Sync Now'}
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
