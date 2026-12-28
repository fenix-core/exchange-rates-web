// In-memory cache that never hands out old data in silence. Nitro's `swr`
// returns whatever it stored, however old: after a quiet night the first
// visitor would read yesterday's rates.
//
//   younger than `freshMs`     → stored value
//   younger than `maxStaleMs`  → stored value, refreshed in the background
//   older                      → wait for the source; if it fails, the stored
//                                value with its own reading time

export interface Reading<T> {
	value: T
	/** Epoch milliseconds at which the source answered. */
	readAt: number
}

export interface FreshCacheOptions {
	freshMs: number
	maxStaleMs: number
	/** After a failure the source is left alone for this long. */
	retryMs: number
	/** Beyond this many keys, the least recently read one is dropped. */
	maxEntries?: number
	now?: () => number
}

interface Entry<T> {
	reading?: Reading<T>
	pending?: Promise<Reading<T>>
	failure?: { at: number, error: unknown }
}

export function createFreshCache<T>({ freshMs, maxStaleMs, retryMs, maxEntries = Infinity, now = Date.now }: FreshCacheOptions) {
	// Callers must build keys from validated values; when those are too many,
	// `maxEntries` keeps this map bounded.
	const entries = new Map<string, Entry<T>>()

	function load(entry: Entry<T>, loader: () => Promise<T>): Promise<Reading<T>> {
		entry.pending ??= loader()
			.then((value) => {
				entry.failure = undefined
				entry.reading = { value, readAt: now() }
				return entry.reading
			})
			.catch((error: unknown) => {
				entry.failure = { at: now(), error }
				throw error
			})
			.finally(() => {
				entry.pending = undefined
			})
		return entry.pending
	}

	return async function read(key: string, loader: () => Promise<T>): Promise<Reading<T>> {
		const entry = entries.get(key) ?? {}
		// Moved to the end: the map is in order of use.
		entries.delete(key)
		entries.set(key, entry)
		if (entries.size > maxEntries) {
			entries.delete(entries.keys().next().value!)
		}

		const { reading, failure } = entry
		const age = reading ? now() - reading.readAt : Infinity
		if (reading && age < freshMs) {
			return reading
		}
		if (failure && now() - failure.at < retryMs) {
			if (reading) {
				return reading
			}
			throw failure.error
		}

		const pending = load(entry, loader)
		if (reading && age < maxStaleMs) {
			pending.catch(() => {})
			return reading
		}
		try {
			return await pending
		}
		catch (error) {
			if (reading) {
				return reading
			}
			throw error
		}
	}
}
