import type { FeaturedRate } from '#shared/utils/catalog'

/** Two rates said the same way on screen and when shared. */
export function useComparison() {
	const { t } = useI18n()

	/** "El USDT vale 157,70 Bs más que el Dólar BCV" */
	function sentenceOf(rate: FeaturedRate, base: FeaturedRate, { amount }: RateChange): string {
		return t(`comparison.${directionOf(amount)}`, { rate: capitalize(rate.article), base: base.article, amount: formatAmount(amount.abs()) })
	}

	/** What a quantity is worth in another currency: `106,69 $`. */
	function convertedText(quantity: Decimal, from: FeaturedRate, fromQuote: Quote, to: FeaturedRate, toQuote: Quote): string | null {
		const cross = crossRate(fromQuote.rate, toQuote.rate)
		if (!cross) {
			return null
		}
		const worth = cross.times(quantity)
		return `${formatRate(worth, worth.lt(10) ? CONVERTING_DECIMALS : undefined)} ${to.symbol}`
	}

	/** `100 € = 106,69 $`. Without names, nothing between two rates of the same currency: `1 $ = 0,92 $` says little. */
	function equivalenceOf(quantity: Decimal, from: FeaturedRate, fromQuote: Quote, to: FeaturedRate, toQuote: Quote): string | null {
		const converted = from.symbol === to.symbol ? null : convertedText(quantity, from, fromQuote, to, toQuote)
		return converted && `${formatQuantity(quantity)} ${from.symbol} = ${converted}`
	}

	return { sentenceOf, convertedText, equivalenceOf }
}
