import { describe, expect, it, vi } from 'vitest'
import { createFreshCache } from '../server/utils/fresh-cache'

function setup() {
	let time = 0
	const read = createFreshCache<string>({ freshMs: 60, maxStaleMs: 300, retryMs: 15, now: () => time })
	return { read, advance: (ms: number) => (time += ms) }
}
const settle = () => new Promise(resolve => setTimeout(resolve))
const fail = () => Promise.reject(new Error('down'))

describe('createFreshCache', () => {
	it('asks once for simultaneous and fresh reads', async () => {
		const { read, advance } = setup()
		const loader = vi.fn(async () => 'a')
		await Promise.all([read('k', loader), read('k', loader)])
		advance(59)
		expect((await read('k', loader)).value).toBe('a')
		expect(loader).toHaveBeenCalledTimes(1)
	})

	it('refreshes in the background while the value is recent', async () => {
		const { read, advance } = setup()
		await read('k', async () => 'a')
		advance(100)
		expect((await read('k', async () => 'b')).value).toBe('a')
		await settle()
		expect(await read('k', fail)).toEqual({ value: 'b', readAt: 100 })
	})

	it('waits for the source when the value is old', async () => {
		const { read, advance } = setup()
		await read('k', async () => 'a')
		advance(300)
		expect(await read('k', async () => 'b')).toEqual({ value: 'b', readAt: 300 })
	})

	it('serves the old value with its own time if the source fails, and does not insist', async () => {
		const { read, advance } = setup()
		await read('k', async () => 'a')
		advance(1000)
		const loader = vi.fn(fail)
		expect(await read('k', loader)).toEqual({ value: 'a', readAt: 0 })
		expect(await read('k', loader)).toEqual({ value: 'a', readAt: 0 })
		expect(loader).toHaveBeenCalledTimes(1)
		advance(15)
		expect((await read('k', async () => 'b')).value).toBe('b')
	})

	it('fails when there is nothing to serve', async () => {
		const { read } = setup()
		await expect(read('k', fail)).rejects.toThrow('down')
	})

	it('forgets the least recently read key when there are too many', async () => {
		const read = createFreshCache<string>({ freshMs: 60, maxStaleMs: 300, retryMs: 15, maxEntries: 2, now: () => 0 })
		const loader = vi.fn(async () => 'a')
		for (const key of ['k1', 'k2', 'k1', 'k3', 'k1', 'k2']) {
			await read(key, loader)
		}
		expect(loader.mock.calls).toHaveLength(4)
	})
})
