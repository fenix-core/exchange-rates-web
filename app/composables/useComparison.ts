import type { FeaturedRate } from '#shared/utils/catalog'

/** "El USDT vale 157,70 Bs más que el Dólar BCV", on screen and when shared. */
export function useComparison() {
	const { t } = useI18n()

	function sentenceOf(rate: FeaturedRate, base: FeaturedRate, { amount }: RateChange): string {
		return t(`comparison.${directionOf(amount)}`, { rate: capitalize(rate.article), base: base.article, amount: formatAmount(amount.abs()) })
	}

	return { sentenceOf }
}
