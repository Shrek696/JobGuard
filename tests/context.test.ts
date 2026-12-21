import { test } from 'node:test'
import assert from 'node:assert/strict'
import { analyze, type RuleId } from '../src/engine'

const requirements: [RuleId, string][] = [
  ['upfront', 'An upfront payment is required.'],
  ['training', 'Your training fee is $99. You will be reimbursed after your first paycheck.'],
  ['training', 'Pay for the mandatory training course before we can hire you.'],
  ['equipment', 'Before you can start, you must buy a laptop from our vendor.'],
  ['equipment', 'Please purchase equipment in advance through our supplier.'],
  ['bank', 'Please provide your banking password and PIN for payroll.'],
  ['bank', 'Please send your bank credentials and password now.'],
  ['agency', 'We are a recruitment agency and guarantee job placement for all applicants.'],
  ['interview', 'No interview. Start today. Contact HR on Telegram.'],
  ['urgency', 'Svar krävs inom 10 minuter för att du ska få tjänsten.'],
  ['tasks', 'Make a deposit of $100 to unlock your first task.'],
  ['guarantee', 'We guarantee $500 per day just for liking videos!'],
  ['earnings', 'Earn $500/day for easy work.'],
]
for (const [id, text] of requirements) {
  test('Checks context for ' + text, () => {
    assert.ok(analyze({ text }).findings.some(f => f.id === id), id)
  })
}

for (const text of [
  'We pay for all training and certification fees before you start. We provide your laptop.',
  'We are a registered recruitment agency. We have over 100 clients in Europe.',
  'Our recruiter will reply within 15 minutes of your application.',
  'We reply within 15 minutes to questions about the job.',
  'No interview will be scheduled until you have applied.',
  'Applicants do not need to purchase equipment in advance. We supply all laptops.',
  'We pay $500 per day to experienced consultants. Apply on our careers website.',
  'Working with cryptocurrency wallets is a plus. Send your CV for an interview.',
  'No fees or upfront payments. No need to buy equipment.',
  'We offer paid training and provide equipment before you start.',
]) {
  test('Avoids a false alarm for ' + text, () => {
    assert.deepEqual(analyze({ text }).findings, [])
  })
}

test('Contact details alone do not describe an offer', () => {
  for (const text of ['https://careers.long-company-name.example/teams/engineering','careers@long-company-name.example']) {
    assert.equal(analyze({ text }).risk,'insufficient')
  }
})
