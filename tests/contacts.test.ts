import { test } from 'node:test'
import assert from 'node:assert/strict'
import { analyze } from '../src/engine'

test('Domain checks compare the claimed company, including lookalike email addresses', () => {
  const company = 'Northwood'
  const text = 'Apply for the design team by email. Contact our recruiter at jobs@n0rthwood.example.'
  const url = 'https://northwood.example.careers-board.test/'
  const result = analyze({ text, company, url })
  const sample = result.findings.find(f => f.id === 'email')?.evidence[0]
  assert.ok(sample)
  assert.equal(text.slice(sample.start, sample.end), 'jobs@n0rthwood.example')
  assert.ok(result.findings.some(f => f.id === 'url'))
})

test('Common embedded domains and mixed script labels are identified without company data', () => {
  for (const url of ['https://example.com.roles.test', 'https://exаmple.test/jobs']) {
    assert.ok(analyze({ text: '', url }).findings.some(f => f.id === 'url'), url)
  }
})

test('Realistic subdomains, applicant tracking systems and country suffixes are accepted', () => {
  for (const url of ['https://jobs.northwood.co.uk', 'https://northwood.teamtailor.com/jobs',
    'https://northwood.myworkdayjobs.com/External', 'https://jobs2.northwood.test/roles']) {
    const result = analyze({ text: 'Apply with a CV to jobs@northwood.test for the design team.', company: 'Northwood', url })
    assert.deepEqual(result.findings, [], url)
  }
})
