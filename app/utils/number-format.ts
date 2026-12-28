// The site writes and calculates with `1.234,56`. Whoever prefers `1,234.56`
// sees and types it that way: separators are swapped at the edge, so the
// grammar, the keypad and what is saved know a single format.

export type DecimalSeparator = 'comma' | 'point'

/** How the calculator shows amounts. Rounding is only for display. */
export interface NumberFormat {
	separator: DecimalSeparator
	decimals: 2 | 4
}
export const DEFAULT_NUMBER_FORMAT: NumberFormat = { separator: 'comma', decimals: 2 }

/**
 * Translates in both directions. The length never changes, so cursor positions
 * stay valid. The dot of `Bs.` and the commas of a sentence are left alone.
 */
export function swapSeparators(text: string, separator: DecimalSeparator): string {
	return separator === 'comma' ? text : text.replace(/(?<!\p{L})[.,]/gu, mark => (mark === '.' ? ',' : '.'))
}
