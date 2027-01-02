import { LogDealerContactBodySchema, type DealerDto } from '@sellox/contracts';
import { describe, expect, it, vi } from 'vitest';
import { AdminApiHttpError } from '../src/lib/apiClient';
import {
  EMPTY_CONTACT,
  buildContactBody,
  buildInviteLog,
  shownCallback,
} from '../src/app/dealers/_lib/contactForm';
import {
  EMPTY_DEALER,
  changedFields,
  dealerToForm,
  readDealerForm,
  toWebUrl,
} from '../src/app/dealers/_lib/dealerForm';
import { describeError, isConflict, isRefusal } from '../src/app/dealers/_lib/errors';
import { checkFile, fileContentType, fitFileName, formatBytes } from '../src/app/dealers/_lib/fileTypes';
import {
  changeFilters,
  countPanelFilters,
  filtersFromSearch,
  filtersToSearch,
  hasFilters,
  sortFor,
} from '../src/app/dealers/_lib/filters';
import { describeActivity, resultStages } from '../src/app/dealers/_lib/labels';
import { linkName } from '../src/app/dealers/_lib/linkName';
import { memberOptions } from '../src/app/dealers/_lib/members';
import { formatPhone, parsePhone, whatsappNumber } from '../src/app/dealers/_lib/phone';
import {
  callbackQuickPicks,
  formatWhen,
  istInputToIso,
  toIstInput,
} from '../src/app/dealers/_lib/time';
import { uploadDealerFile } from '../src/app/dealers/_lib/upload';
import { joinPages, keepNewer } from '../src/app/dealers/_lib/useDealerList';
import { buildInvite, whatsappUrl } from '../src/app/dealers/_lib/whatsappMessage';

const MEMBER = '5c2f4a0e-3b1d-4c55-9a53-0d5b4a8f1e01';
/** 2 Jan 2027, 11:30 pm in India. */
const NOW = Date.parse('2027-01-02T18:00:00Z');

const DEALER: DealerDto = {
  id: '0e6d3a52-1f0b-4b60-8f3e-7f8f8a3a1b01',
  name: 'Green Leaf Cars',
  district: 'Kollam',
  locality: 'Ayathil',
  address: 'Ayathil, Kollam',
  phone: '+919810000001',
  altPhones: ['+914842000001'],
  whatsapp: null,
  email: null,
  websiteUrl: null,
  source: 'SHEET',
  stage: 'DISCOVERED',
  catalogStatus: 'NOT_ASKED',
  callbackAt: null,
  lastContactedAt: null,
  assignee: null,
  notes: null,
  fileCount: 0,
  version: 3,
  createdAt: '2027-01-01T00:00:00.000Z',
  updatedAt: '2027-01-01T00:00:00.000Z',
};

describe('filters in the address bar', () => {
  it('survives a round trip', () => {
    const filters = {
      q: 'green & leaf',
      district: 'Kollam',
      locality: 'Ayathil',
      stage: 'NO_ANSWER',
      catalogStatus: 'ASKED',
      assigneeId: MEMBER,
      callbackDue: true,
      includeMapFinds: true,
    } as const;
    expect(filtersFromSearch(new URLSearchParams(filtersToSearch(filters)))).toEqual(filters);
  });

  it('drops only the values it does not know', () => {
    const search = new URLSearchParams(
      'stage=SOMETHING&district=Kollam&assigneeId=bob&callbackDue=false&other=1',
    );
    expect(filtersFromSearch(search)).toEqual({ district: 'Kollam' });
  });

  it('forgets the place when the district changes, and only then', () => {
    const filters = { district: 'Kollam', locality: 'Ayathil' };
    expect(changeFilters(filters, { district: 'Kannur' })).toEqual({ district: 'Kannur' });
    expect(filtersToSearch(changeFilters(filters, { district: undefined }))).toBe('');
    expect(changeFilters(filters, { stage: 'CONTACTED' })).toMatchObject(filters);
  });

  it('counts the filters hidden on phones and sorts callback views by time', () => {
    expect(countPanelFilters({ q: 'x', stage: 'CONTACTED', district: 'Kollam' })).toBe(1);
    expect(hasFilters({})).toBe(false);
    expect(hasFilters({ q: 'x' })).toBe(true);
    expect(sortFor({})).toBe('name');
    expect(sortFor({ callbackDue: true })).toBe('callback');
    expect(sortFor({ stage: 'CALLBACK_WAITING' })).toBe('callback');
  });
});

describe('phone numbers', () => {
  it.each([
    ['96569 55588', '+919656955588'],
    ['096569 55588', '+919656955588'],
    ['+91 97459-97847', '+919745997847'],
    ['919745997847', '+919745997847'],
    ['0484 7122586', '+914847122586'],
    ['+971 50 123 4567', '+971501234567'],
    ['12345', null],
    ['call me', null],
  ])('reads %s', (input, expected) => {
    expect(parsePhone(input)).toBe(expected);
  });

  it.each(['+919656955588', '+914847122586', '+971501234567', '+9118001234567'])(
    'shows %s in a form it can read again',
    (phone) => {
      expect(parsePhone(formatPhone(phone))).toBe(phone);
    },
  );

  it('groups Indian mobile numbers', () => {
    expect(formatPhone('+919656955588')).toBe('96569 55588');
    expect(formatPhone('+914847122586')).toBe('04847122586');
  });

  it('only messages numbers that can have WhatsApp', () => {
    expect(whatsappNumber({ whatsapp: '+971501234567', phone: null })).toBe('+971501234567');
    expect(whatsappNumber({ whatsapp: null, phone: '+919656955588' })).toBe('+919656955588');
    expect(whatsappNumber({ whatsapp: null, phone: '+914847122586' })).toBeNull();
    expect(whatsappNumber({ whatsapp: null, phone: null })).toBeNull();
  });
});

describe('India time', () => {
  it.each([
    ['2027-01-02T11:00:00Z', 'Today, 4:30 pm'],
    // Still 2 January in London, already the 3rd in India.
    ['2027-01-02T18:30:00Z', 'Tomorrow, 12:00 am'],
    ['2027-01-01T18:29:00Z', 'Yesterday, 11:59 pm'],
    ['2027-01-05T05:30:00Z', '5 Jan, 11:00 am'],
    ['2026-12-25T06:30:00Z', '25 Dec 2026, 12:00 pm'],
  ])('shows %s', (iso, expected) => {
    expect(formatWhen(iso, NOW)).toBe(expected);
  });

  it('reads and fills the date field in India time', () => {
    expect(istInputToIso('2027-01-03T10:00')).toBe('2027-01-03T04:30:00.000Z');
    expect(toIstInput(Date.parse('2027-01-03T04:30:00Z'))).toBe('2027-01-03T10:00');
    expect(istInputToIso('')).toBeNull();
    expect(istInputToIso('2027-02-31T99:00')).toBeNull();
  });

  it('offers quick callback times', () => {
    expect(callbackQuickPicks(NOW)).toEqual([
      { label: 'In 1 hour', value: '2027-01-03T00:30' },
      { label: 'Tomorrow 10 am', value: '2027-01-03T10:00' },
      { label: 'Tomorrow 4 pm', value: '2027-01-03T16:00' },
    ]);
  });
});

describe('logging a contact', () => {
  it('asks for a result of a call, but lets a live dealer stay live', () => {
    expect(buildContactBody(EMPTY_CONTACT, DEALER, NOW)).toEqual({ error: 'Choose what happened.' });
    expect(buildContactBody(EMPTY_CONTACT, { ...DEALER, stage: 'LIVE_SYNCING' }, NOW)).toMatchObject({
      body: { kind: 'CALL', version: 3 },
    });
    expect(buildContactBody({ ...EMPTY_CONTACT, kind: 'NOTE', note: '  ' }, DEALER, NOW)).toEqual({
      error: 'Write a note or choose what happened.',
    });
  });

  it('sends what changed and nothing else', () => {
    const result = buildContactBody(
      {
        ...EMPTY_CONTACT,
        stage: 'IN_PROGRESS',
        catalogStatus: 'NOT_ASKED',
        callbackAt: '2027-01-09T10:00',
        note: ' Call Biju ',
      },
      DEALER,
      NOW,
    );
    expect('body' in result && LogDealerContactBodySchema.parse(result.body)).toEqual({
      kind: 'CALL',
      stage: 'IN_PROGRESS',
      note: 'Call Biju',
      version: 3,
    });
  });

  it('takes a future callback time in India time', () => {
    const draft = { ...EMPTY_CONTACT, stage: 'CALLBACK_WAITING' } as const;
    expect(buildContactBody({ ...draft, callbackAt: '2027-01-03T10:00' }, DEALER, NOW)).toMatchObject(
      { body: { callbackAt: '2027-01-03T04:30:00.000Z' } },
    );
    expect(buildContactBody({ ...draft, callbackAt: '2027-01-02T10:00' }, DEALER, NOW)).toEqual({
      error: 'Choose a callback time that is still to come.',
    });
  });

  it('keeps a coming callback and clears a missed one', () => {
    const draft = { ...EMPTY_CONTACT, stage: 'CALLBACK_WAITING' } as const;
    const coming = { ...DEALER, callbackAt: '2027-01-03T04:30:00.000Z' };
    const missed = { ...DEALER, callbackAt: '2027-01-01T04:30:00.000Z' };
    expect(shownCallback(draft, coming, NOW)).toBe('2027-01-03T10:00');
    expect(shownCallback(draft, missed, NOW)).toBe('');
    expect(buildContactBody(draft, missed, NOW)).toMatchObject({ body: { callbackAt: null } });
  });

  it('never offers "New", and "Live" only to a live dealer', () => {
    expect(resultStages('CONTACTED')).toEqual([
      'NO_ANSWER',
      'CONTACTED',
      'CALLBACK_WAITING',
      'IN_PROGRESS',
      'CONSENTED',
      'REJECTED',
      'WRONG_NUMBER',
    ]);
    expect(resultStages('LIVE_SYNCING')).toContain('LIVE_SYNCING');
  });

  it('logs an invite without moving a dealer backwards', () => {
    expect(buildInviteLog(DEALER)).toMatchObject({
      kind: 'WHATSAPP',
      stage: 'CONTACTED',
      catalogStatus: 'ASKED',
    });
    const later = buildInviteLog({ stage: 'CONSENTED', catalogStatus: 'RECEIVED', version: 9 });
    expect(later).toEqual({ kind: 'WHATSAPP', version: 9 });
  });
});

describe('WhatsApp invite', () => {
  it.each(['en', 'ml'] as const)('names the dealer, us and what to send (%s)', (language) => {
    const text = buildInvite('Green Leaf Cars', language);
    for (const part of ['Green Leaf Cars', 'Sell-Ox', 'onwaymarket.in', 'PDF', 'Excel']) {
      expect(text).toContain(part);
    }
    expect(text).not.toMatch(/free|₹|\d|—/i);
  });

  it('builds a link WhatsApp understands', () => {
    const url = new URL(whatsappUrl('+919656955588', 'Hi & bye\nok'));
    expect(url.pathname).toBe('/919656955588');
    expect(url.searchParams.get('text')).toBe('Hi & bye\nok');
  });
});

describe('dealer form', () => {
  it('changes nothing when nothing was typed', () => {
    const result = readDealerForm(dealerToForm(DEALER));
    expect('body' in result && changedFields(DEALER, result.body)).toBeNull();
  });

  it('sends only the changed fields', () => {
    const result = readDealerForm({
      ...dealerToForm(DEALER),
      phone: '98100 00002',
      locality: '',
      altPhones: ['', '0484 2000001'],
      websiteUrl: 'example.com/cars',
      assigneeId: MEMBER,
    });
    expect('body' in result && changedFields(DEALER, result.body)).toEqual({
      phone: '+919810000002',
      locality: null,
      websiteUrl: 'https://example.com/cars',
      assigneeId: MEMBER,
      version: 3,
    });
  });

  it('points at each wrong field', () => {
    const result = readDealerForm({
      ...EMPTY_DEALER,
      phone: '123',
      altPhones: ['x'],
      email: 'me@',
      websiteUrl: 'javascript:alert(1)',
    });
    expect('errors' in result && Object.keys(result.errors).sort()).toEqual([
      'altPhones',
      'district',
      'email',
      'name',
      'phone',
      'websiteUrl',
    ]);
  });

  it('accepts web links only', () => {
    expect(toWebUrl(' drive.google.com/x ')).toBe('https://drive.google.com/x');
    expect(toWebUrl('ftp://example.com')).toBeNull();
    expect(toWebUrl('hello')).toBeNull();
  });
});

describe('files', () => {
  const file = (name: string, type = '', size = 10) => ({ name, type, size });

  it('finds the type from the name when the browser is silent or wrong', () => {
    expect(fileContentType(file('photo.HEIC'))).toBe('image/heic');
    expect(fileContentType(file('stock.csv', 'application/vnd.ms-excel'))).toBe('text/csv');
    expect(fileContentType(file('cars.zip', 'application/x-zip-compressed'))).toBe('application/zip');
    expect(fileContentType(file('scan', 'image/png'))).toBe('image/png');
  });

  it('refuses what the API would refuse', () => {
    expect(checkFile(file('page.html', 'application/pdf'))).toHaveProperty('error');
    expect(checkFile(file('logo.svg', 'image/svg+xml'))).toHaveProperty('error');
    expect(checkFile(file('a.pdf', '', 0))).toEqual({ error: 'This file is empty.' });
    expect(checkFile(file('a.mp4', '', 51 * 1024 * 1024))).toEqual({
      error: 'This file is 51 MB. The limit is 50 MB.',
    });
    expect(checkFile(file('a.mp4', '', 50 * 1024 * 1024))).toEqual({ contentType: 'video/mp4' });
  });

  it('shortens long names before the extension', () => {
    const short = fitFileName(`${'a'.repeat(300)}.pdf`);
    expect(short).toHaveLength(200);
    expect(short.endsWith('a.pdf')).toBe(true);
    expect(formatBytes(2_400_000)).toBe('2.3 MB');
    expect(formatBytes(5)).toBe('1 KB');
  });

  it('names links', () => {
    expect(linkName('https://docs.google.com/spreadsheets/d/1')).toBe('Google Sheet');
    expect(linkName('https://drive.google.com/drive/folders/1')).toBe('Google Drive');
    expect(linkName('https://www.example.com/cars')).toBe('example.com');
  });

  const upload = (storedFileId: string | null) => {
    const api = {
      createFile: vi.fn(async () => ({
        fileId: 'f1',
        uploadUrl: 'https://storage.example/f1',
        headers: { 'Content-Type': 'application/pdf', 'Content-Length': '4' },
      })),
      completeFile: vi.fn(async () => ({ ...DEALER, sheetData: null, activities: [], files: [] })),
    };
    const put = vi.fn(async () => undefined);
    const onStored = vi.fn();
    const run = uploadDealerFile({
      api,
      dealerId: DEALER.id,
      file: new File(['%PDF'], 'stock.pdf'),
      contentType: 'application/pdf',
      isCatalog: true,
      storedFileId,
      onProgress: () => undefined,
      onStored,
      put,
    });
    return { api, put, onStored, run };
  };

  it('uploads in three steps without the headers browsers forbid', async () => {
    const { api, put, onStored, run } = upload(null);
    await run;
    expect(api.createFile).toHaveBeenCalledWith(DEALER.id, {
      name: 'stock.pdf',
      contentType: 'application/pdf',
      sizeBytes: 4,
      isCatalog: true,
    });
    expect(put).toHaveBeenCalledWith(
      expect.objectContaining({ headers: { 'Content-Type': 'application/pdf' } }),
    );
    expect(onStored).toHaveBeenCalledWith('f1');
    expect(api.completeFile).toHaveBeenCalledWith(DEALER.id, 'f1');
  });

  it('only repeats the last step when the file already arrived', async () => {
    const { api, put, run } = upload('f0');
    await run;
    expect(api.createFile).not.toHaveBeenCalled();
    expect(put).not.toHaveBeenCalled();
    expect(api.completeFile).toHaveBeenCalledWith(DEALER.id, 'f0');
  });
});

describe('dealer pages', () => {
  const page = (dealers: DealerDto[]) => ({ dealers, total: 9, nextCursor: null });
  const other = { ...DEALER, id: 'other' };

  it('does not show a dealer twice', () => {
    const joined = joinPages(page([DEALER]), page([DEALER, other]));
    expect(joined.dealers.map(({ id }) => id)).toEqual([DEALER.id, 'other']);
  });

  it('keeps a row saved here when an older answer arrives', () => {
    const saved = { ...DEALER, version: 4, stage: 'CONTACTED' } as const;
    const changed = new Map([[DEALER.id, saved]]);
    expect(keepNewer(page([DEALER]), changed).dealers[0]?.stage).toBe('CONTACTED');
    const newer = { ...DEALER, version: 5 };
    expect(keepNewer(page([newer]), changed).dealers[0]).toBe(newer);
  });
});

describe('words', () => {
  it('writes history as sentences', () => {
    const activity = { kind: 'CALL', fromStage: null, toStage: null, note: null, actorName: 'Anu' } as const;
    expect(describeActivity(activity)).toBe('Anu called.');
    expect(
      describeActivity({ ...activity, fromStage: 'DISCOVERED', toStage: 'NO_ANSWER' }),
    ).toBe('Anu called. Status changed from New to Not connected.');
    expect(
      describeActivity({ ...activity, kind: 'NOTE', fromStage: 'CONTACTED', toStage: 'REJECTED' }),
    ).toBe('Anu changed the status from Called to Not interested.');
  });

  it('lists me first and leaves out people without access', () => {
    const member = (id: string, name: string, active = true) => ({ id, name, phone: null, active });
    const team = [member('a', 'Anu'), member('b', 'Biju'), member('c', 'Cini', false)];
    const me = { name: 'Biju', memberId: 'b', canManageTeam: false };
    expect(memberOptions(team, me).map(({ label }) => label)).toEqual(['Me (Biju)', 'Anu']);
    expect(memberOptions(team, null, 'c').map(({ value }) => value)).toEqual(['a', 'b', 'c']);
  });

  it('explains errors in plain words', () => {
    const http = (status: number, code: AdminApiHttpError['code'], message: string) =>
      new AdminApiHttpError({ status, code, message });
    const stale = http(409, 'CONFLICT', 'Someone else changed this dealer.');
    expect(describeError(stale)).toBe('Someone else changed this dealer.');
    expect(isConflict(stale)).toBe(true);
    expect(isRefusal(http(500, 'INTERNAL_ERROR', 'x'))).toBe(false);
    expect(describeError(http(500, 'INTERNAL_ERROR', 'HTTP 500'))).toMatch(/server/);
    expect(describeError(new TypeError('Failed to fetch'))).toMatch(/internet/);
    expect(
      describeError(
        new AdminApiHttpError({
          status: 400,
          code: 'VALIDATION_ERROR',
          message: 'Request validation failed',
          details: [{ field: 'email', message: 'Invalid email' }],
        }),
      ),
    ).toBe('Invalid email');
  });
});
