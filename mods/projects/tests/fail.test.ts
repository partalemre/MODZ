import { expect, test } from 'claude-code/testing'

import { failKindOf, kindOfError, EstimateFailure } from '../hooks/fail'
import { setLang } from '../hooks/kit/lang'
import { words } from '../hooks/words'

test('a model failure is named in plain words, never in the model\'s own terms', () => {
  const api = (error: string, status: number | null = 500) => failKindOf({ reason: 'api-error', status, error })
  expect(api('overloaded', 529)).toBe('busy')
  expect(api('server_error')).toBe('busy')
  expect(api('rate_limit', 429)).toBe('limit')
  expect(api('billing_error', 400)).toBe('limit')
  expect(api('authentication_failed', 401)).toBe('refused')
  expect(api('unknown', null)).toBe('network')
  expect(api('invalid_request', 400)).toBe('unknown')
  expect(failKindOf({ reason: 'aborted' })).toBe('timeout')
  expect(failKindOf({ reason: 'empty-reply' })).toBe('empty')
  expect(kindOfError(new EstimateFailure('busy', 'model: overloaded'))).toBe('busy')
  expect(kindOfError(new Error('blocked model'))).toBe('unknown')
  setLang('tr')
  expect(words().why.busy).toBe('Claude şu an çok yoğun')
  setLang('en')
})
