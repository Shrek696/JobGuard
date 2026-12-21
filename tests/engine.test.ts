import assert from 'node:assert/strict';
import { test } from 'node:test';
import { analyze, type RuleId } from '../src/engine';

const examples: Partial<Record<RuleId, string>> = {
  upfront: 'Pay a refundable $95 registration fee before you start the job.',
  earnings: 'Earn $500 every day with just a few clicks.',
  guarantee: 'Our program guarantees nothing until we review your profile. Employment is guaranteed.',
  agency: 'The recruitment agency requires a $240 placement fee before you start.',
  crypto: 'To activate your account, transfer 60 USDT to the wallet address.',
  forward: 'We will mail you a check. Deposit it in your personal account and send the rest to our vendor.',
  reship: 'Receive parcels at home, repackage them and ship them to a new address.',
  tasks: 'Like videos. Top up your account with 60 USDT to unlock tasks and withdraw your earnings.',
  bank: 'Send your online banking username, password and PIN to confirm payroll.',
  identity: 'Upload a copy of your passport before the interview.',
  interview: 'Recruitment interview only via Telegram. No phone calls.',
  urgency: 'Reply within 15 minutes or lose your spot.',
  training: 'Please pay a non-refundable training fee of $120 before the start date.',
  equipment: 'Buy your equipment from our approved supplier before starting.',
};

for (const [id, message] of Object.entries(examples)) {
  test(`detects ${id} in a complete recruiting message`, () => {
    const result = analyze({ text: message });
    const finding = result.findings.find((item) => item.id === id);
    assert.ok(finding, JSON.stringify(result));
    assert.ok(finding.evidence.length > 0);
    for (const { field, start, end } of finding.evidence) {
      assert.equal(field, 'text');
      assert.ok(start >= 0 && end <= message.length && start < end);
      assert.ok(message.slice(start, end).trim());
    }
  });
}

test('preserves UTF-16 offsets in the Swedish example and groups repeated cues', () => {
  const text = '🪿 Produkttestare på distans\nTjäna 3\u00a0000 kr om dagen på att betygsätta produkter hemifrån.\n'
    + 'Betala 499 kr för att få ditt första uppdrag.\nSvara inom 15 minuter för att säkra din plats.\n'
    + 'Betala 299 kr för att börja.';
  const { risk, findings } = analyze({ text });
  assert.equal(risk, 'high');
  assert.deepEqual(findings.map(({ id }) => id), ['upfront', 'earnings', 'urgency']);
  const evidence = Object.fromEntries(findings.map(({ id, evidence }) => [
    id, evidence.map(({ start, end }) => text.slice(start, end)),
  ]));
  assert.deepEqual(evidence.upfront, ['Betala 499 kr', 'Betala 299 kr']);
  assert.deepEqual(evidence.earnings, ['3\u00a0000 kr om dagen']);
  assert.deepEqual(evidence.urgency, ['inom 15 minuter']);
});

test('classifies a lone fee as suspicious and corroborating time pressure as high risk', () => {
  const fee = 'Pay $95 to start.';
  assert.equal(analyze({ text: fee }).risk, 'suspicious');
  assert.equal(analyze({ text: `${fee} Reply within 15 minutes.` }).risk, 'high');
});

test('returns the original full-width Unicode evidence', () => {
  const text = '🧪开始工作前请支付４９９元领取第一个任务。';
  const result = analyze({ text });
  const evidence = result.findings.find(({ id }) => id === 'upfront')?.evidence[0];
  assert.ok(evidence, JSON.stringify(result));
  assert.equal(text.slice(evidence.start, evidence.end), '支付４９９元');
});

test('recognizes mixed-script currency codes and a short Chinese interview claim', () => {
  const japanese = analyze({ text: '参加するにはUSDTを送金してください。' });
  assert.ok(japanese.findings.some(({ id }) => id === 'crypto'));
  const chinese = analyze({ text: '免面试。' });
  assert.deepEqual(chinese.findings.map(({ id }) => id), ['interview']);
});

const ordinary = [
  'We pay $80 per hour for a remote support role. The team meets on WhatsApp and Telegram. Apply with your CV and references.',
  'Remote software engineer, salary $250,000 per year plus annual bonus. Two interviews. We cover the cost of training and provide all equipment.',
  'Competitive salary. No application fees. Never share your bank password. Do not send money to recruiters.',
  'Logistics coordinator. Receive packages at our warehouse and forward them to regional offices during your shift. Apply with your CV.',
  'Apply with your CV. Please provide bank account details after signing the contract for payroll.',
  'Our company offers paid training. We pay $300 a day for consulting. Employees usually work from home.',
  'Base salary is guaranteed for the first 12 months. Additional commission varies with sales volume. Apply with your CV.',
  'This research position evaluates products. Apply with a portfolio and complete a video interview.',
  'Our equipment supplier ships the laptop to you. There is no charge and we pay for training.',
  'We pay a $100 onboarding bonus to start. Please send your CV to apply.',
  'La formation est payée par la société. Ne payez pas de frais de candidature.',
  'Die Schulung wird vom Arbeitgeber bezahlt. Zahlen Sie niemals eine Bewerbungsgebühr.',
  'Garanterad lön enligt kollektivavtal. Sök tjänsten med ditt CV.',
  'Vi söker en utvecklare på distans. Lönen är 80 000 kr i månaden. Du behöver inte betala några avgifter. Vi står för utrustning och utbildning.',
];

for (const [index, text] of ordinary.entries()) {
  test(`ordinary recruitment example ${index + 1} stays clear`, () => {
    assert.deepEqual(analyze({ text }), { risk: 'clear', findings: [] });
  });
}

test('suppresses examples quoted under a warning heading', () => {
  for (const heading of ['Scam warning', 'Betrugswarnung', 'Varning för bedrägerier']) {
    const text = `${heading}\n\nPay a $200 application fee to join. Reply within 10 minutes.\n\nSend your passport before the interview.`;
    assert.equal(analyze({ text }).risk, 'clear', heading);
  }
});

test('isolates a negative statement from a following payment demand', () => {
  const text = 'We do not ask for your passport, but pay $95 to begin your first shift.';
  const { findings } = analyze({ text });
  assert.deepEqual(findings.map((item) => item.id), ['upfront']);
});

test('keeps company, pasted link, and optional website evidence in their own fields', () => {
  const input = {
    company: 'Northwind (northwind.example)',
    text: 'Apply by sending your CV to jobs@outside.example. Visit https://northwind.other.example/apply.',
    url: '  https://northwind.example@other.example/apply  ',
  };
  const { findings } = analyze(input);
  const email = findings.find(({ id }) => id === 'email');
  assert.ok(email);
  assert.deepEqual(email.evidence.map(({ field, start, end }) => [field, input[field].slice(start, end)]), [
    ['text', 'jobs@outside.example'],
  ]);
  const url = findings.find(({ id }) => id === 'url');
  assert.ok(url);
  assert.deepEqual(url.evidence.map(({ field, start, end }) => [field, input[field].slice(start, end)]), [
    ['text', 'https://northwind.other.example/apply'],
    ['url', 'https://northwind.example@other.example/apply'],
  ]);
});

test('allows an ordinary hiring address and an international domain', () => {
  const result = analyze({
    company: 'Northwind (northwind.example)',
    text: 'Apply with your CV at careers@northwind.example. The second office posts roles at https://採用.example.',
    url: 'https://jobs.northwind.example',
  });
  assert.deepEqual(result, { risk: 'clear', findings: [] });
});

test('returns no original content or retained findings and makes no requests', (context) => {
  const request = context.mock.method(globalThis, 'fetch', () => assert.fail('Unexpected outbound request'));
  const text = 'Please apply with your CV. Private marker: JOBGUARD-LOCAL-FIXTURE.';
  const result = analyze({ text, url: 'https://careers.example' });
  assert.doesNotMatch(JSON.stringify(result), /JOBGUARD-LOCAL-FIXTURE|careers\.example/u);
  assert.deepEqual(analyze({ text: '' }), { risk: 'insufficient', findings: [] });
  assert.equal(request.mock.callCount(), 0);
});

test('scans through 30,000 UTF-16 code units and keeps evidence bounded', () => {
  const marker = 'Pay $95 to start.';
  const text = 'Apply. '.repeat(4000).padEnd(30_000 - marker.length, ' ') + marker;
  assert.equal(text.length, 30_000);
  const result = analyze({ text });
  const evidence = result.findings.find(({ id }) => id === 'upfront')?.evidence[0];
  assert.ok(evidence, JSON.stringify(result));
  assert.equal(text.slice(evidence.start, evidence.end), 'Pay $95');
  const many = analyze({ text: `${marker} `.repeat(1000) });
  assert.equal(many.findings.length, 1);
  assert.ok(many.findings[0].evidence.length <= 6);
});
