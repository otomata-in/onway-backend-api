export type InviteLanguage = 'en' | 'ml';

export const INVITE_LANGUAGES: readonly { readonly value: InviteLanguage; readonly label: string }[] =
  [
    { value: 'en', label: 'English' },
    { value: 'ml', label: 'മലയാളം' },
  ];

export function buildInvite(dealerName: string, language: InviteLanguage): string {
  const lines =
    language === 'en'
      ? [
          `Hello ${dealerName},`,
          '',
          'We are Sell-Ox (onwaymarket.in), an online marketplace for Kerala. We would like to invite you to list your used cars with us.',
          '',
          'Could you please share your catalog or stock list? Just reply here with photos, a PDF, an Excel file or a link.',
          '',
          'Thank you,',
          'Sell-Ox team',
        ]
      : [
          `നമസ്കാരം ${dealerName},`,
          '',
          'ഞങ്ങൾ Sell-Ox (onwaymarket.in) ആണ്, കേരളത്തിനായുള്ള ഓൺലൈൻ മാർക്കറ്റ്‌പ്ലേസ്. നിങ്ങളുടെ യൂസ്ഡ് കാറുകൾ ഇവിടെ ലിസ്റ്റ് ചെയ്യാൻ ഞങ്ങൾ നിങ്ങളെ ക്ഷണിക്കുന്നു.',
          '',
          'നിങ്ങളുടെ കാറ്റലോഗോ സ്റ്റോക്ക് ലിസ്റ്റോ അയച്ചുതരാമോ? ഫോട്ടോകൾ, PDF, Excel ഫയൽ അല്ലെങ്കിൽ ലിങ്ക് ഈ മെസേജിന് മറുപടിയായി അയച്ചാൽ മതി.',
          '',
          'നന്ദി,',
          'Sell-Ox ടീം',
        ];
  return lines.join('\n');
}

export function whatsappUrl(phone: string, message: string): string {
  return `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
}
