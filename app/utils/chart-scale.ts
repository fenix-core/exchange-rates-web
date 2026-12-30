// Geometry of the history chart. The only place where rates become `number`:
// these are coordinates, never amounts to read.

export interface ValueScale {
	low: number
	high: number
	ticks: number[]
	/** Decimals the ticks need. */
	decimals: number
}

/** Round values around the data. The axis does not start at zero. */
export function valueScale(values: number[], count = 4): ValueScale {
	let low = Math.min(...values)
	let high = Math.max(...values)
	if (high === low) {
		const margin = Math.abs(low) * 0.01 || 1
		low -= margin
		high += margin
	}
	const rough = (high - low) / count
	const power = 10 ** Math.floor(Math.log10(rough))
	const step = [1, 2, 5, 10].find(factor => factor * power >= rough * 0.999)! * power
	const first = Math.floor(low / step + 1e-9)
	const last = Math.ceil(high / step - 1e-9)
	return {
		low: first * step,
		high: last * step,
		ticks: Array.from({ length: last - first + 1 }, (_, index) => (first + index) * step),
		decimals: Math.max(0, -Math.floor(Math.log10(step) + 1e-9)),
	}
}

/** Moves labels apart, keeping their order and staying within the limits. */
export function spreadLabels(positions: number[], gap: number, top: number, bottom: number): number[] {
	const order = positions.map((_, index) => index).sort((a, b) => positions[a]! - positions[b]!)
	const result = [...positions]
	let limit = top
	for (const index of order) {
		result[index] = Math.max(positions[index]!, limit)
		limit = result[index]! + gap
	}
	limit = bottom
	for (const index of order.reverse()) {
		result[index] = Math.min(result[index]!, limit)
		limit = result[index]! - gap
	}
	return result
}

/** Days for the labels of the time axis, evenly spaced, with both ends. */
export function dayTicks(from: string, to: string, count: number): string[] {
	const start = Date.parse(from)
	const days = Math.round((Date.parse(to) - start) / 86_400_000)
	let parts = Math.max(1, Math.min(count - 1, days))
	// Within a week, rounding to whole days would show as a skipped date.
	while (days < 7 && days % parts) {
		parts--
	}
	const ticks = Array.from({ length: parts + 1 }, (_, index) => new Date(start + Math.round((days * index) / parts) * 86_400_000).toISOString().slice(0, 10))
	return [...new Set(ticks)]
}
