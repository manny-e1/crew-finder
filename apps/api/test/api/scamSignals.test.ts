import { scanPost } from '../../src/services/scamSignals.js';

const codes = (title: string, text: string) => scanPost({ title, text }).map((s) => s.code);

describe('UPFRONT_FEE', () => {
  test.each([
    'A registration fee applies',
    'audition fee required',
    'Small application fee',
    'processing fee of the form',
    'Leave a deposit first',
    'You must pay to apply',
    'Please send money to confirm',
    'Pay 500 birr to secure your slot',
    '300 ETB fee for the form',
    'Send your payment by telebirr',
    'CBE account 1000123456789',
    'ቅድመ ክፍያ ያስፈልጋል',
    'የመመዝገቢያ ወጪ',
    'ክፍያ አለ',
    '500 ብር',
  ])('fires on %s', (text) => {
    const signals = scanPost({ title: 'Casting', text });
    const fee = signals.find((s) => s.code === 'UPFRONT_FEE');
    expect(fee?.severity).toBe('high');
    expect(fee?.excerpt.length).toBeGreaterThan(0);
  });

  test('does not fire on a daily rate', () => {
    expect(codes('Casting', 'Paid role, 5,000 birr per day')).not.toContain('UPFRONT_FEE');
  });
});

describe('OFF_PLATFORM_CONTACT', () => {
  test.each([
    'Call +251911223344',
    'Call +251 711 223 344',
    'Call 0911223344',
    'Call 0711223344',
    'Mail casting@example.com',
    'Join t.me/castingroom',
    'Chat wa.me/251911223344',
    'Message us on WhatsApp',
    'Find us on Telegram',
    'We are on Viber',
    'Reach me on imo',
    'Contact @castingaddis',
    'DM me for details',
    'call me today',
    'inbox me now',
  ])('fires on %s', (text) => {
    const signals = scanPost({ title: 'Casting', text });
    const contact = signals.find((s) => s.code === 'OFF_PLATFORM_CONTACT');
    expect(contact?.severity).toBe('medium');
    expect(contact?.excerpt.length).toBeGreaterThan(0);
  });
});

test('both codes fire once each with excerpts', () => {
  const signals = scanPost({ title: 'Casting', text: 'registration fee 500 birr, call 0911223344' });
  expect(signals.map((s) => s.code)).toEqual(['UPFRONT_FEE', 'OFF_PLATFORM_CONTACT']);
});

test('a clean post produces nothing', () => {
  expect(
    scanPost({
      title: 'Lead role in a short film',
      text: 'Looking for a lead actor for a ten minute short film shooting in Addis Ababa.',
    })
  ).toEqual([]);
});
