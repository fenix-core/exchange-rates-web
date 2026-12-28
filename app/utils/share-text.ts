export interface SharedRate {
	name: string
	/** `948,97 Bs` */
	value: string
	/** When it is in force: `Vigente desde miércoles 23/12`. */
	validity: string
	/** An amount at this rate: `100 $ = 94.897,00 Bs`. */
	conversion?: string
}

export interface SharedMessage {
	/** What is said first: a title, a total or some comparisons. */
	lines: string[]
	rates: SharedRate[]
	/** Query that opens the same result. */
	search?: string
}

/**
 * Text to send to someone. A figure without its rate and date means nothing the
 * next day, so every rate goes under its validity.
 */
export function shareText({ lines, rates }: SharedMessage, url: string): string {
	const byValidity = new Map<string, string[]>()
	for (const { name, value, validity, conversion } of rates) {
		const group = byValidity.get(validity) ?? []
		group.push(`${name}: ${value}${conversion ? ` (${conversion})` : ''}`)
		byValidity.set(validity, group)
	}
	const groups = [...byValidity].map(([validity, group]) => [validity, ...group].filter(Boolean))
	return [lines, ...groups, [url]].filter(block => block.length).map(block => block.join('\n')).join('\n\n')
}
