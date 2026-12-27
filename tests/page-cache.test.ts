import { describe, expect, it } from 'vitest'
import { pageCacheControl } from '../server/utils/page-cache'

describe('pageCacheControl', () => {
	it('makes browsers revalidate while shared caches keep the window', () => {
		expect(pageCacheControl({ maxAge: 120 })).toBe('public, max-age=0, s-maxage=120, must-revalidate')
	})

	it('leaves uncached routes alone', () => {
		expect(pageCacheControl(undefined)).toBeUndefined()
		expect(pageCacheControl(false)).toBeUndefined()
	})
})
