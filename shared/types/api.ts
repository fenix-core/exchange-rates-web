// Response shapes of exchange-rates-api (`src/models.rs`). Decimals travel as
// strings so no precision is lost — parse them with `decimal.js-light`, never
// with `Number()`.

/** `<` down, `=` same, `>` up, `?` unknown — compared with the previous rate. */
export type RateStatus = '<' | '=' | '>' | '?'

export interface ContributingSource {
	currency: string
	provider_code: string
	published_at: string
	rate: string
	trade_side: string
}

export interface ApiRate {
	source: string | null
	currency: string | null
	base_currency: string | null
	timestamp: string | null
	rate: string | null
	inverted_rate: string | null
	previous_rate: string | null
	percent_difference: string | null
	amount_difference: string | null
	status: RateStatus | null
	trade_side?: string
	median_rate?: string
	sample_size?: number
	published_at?: string
	valid_from?: string
	valid_until?: string
	/** Instant at which an already published rate replaces this one. */
	next_valid_from?: string
	contributing_sources?: { formula: string, sources: ContributingSource[] }
}

export interface ApiRatesList {
	source: string
	base_url: string
	timestamp: string
	base_currency: string
	rates: Record<string, ApiRate>
}

/** One publication in `/history`. */
export interface ApiHistoryItem {
	published_at: string
	valid_from: string
	rate: string
}

export interface ApiHistory {
	data: ApiHistoryItem[]
}

/** What our BFF returns for a range of days: each rate by the day it applies from. */
export interface HistoryReading {
	/**
	 * The last two that apply from a day before the range, oldest first: the one in
	 * force on its first day, and the one that rate is compared with.
	 */
	previous: ApiHistoryItem[]
	/** Oldest first, one per day. */
	items: ApiHistoryItem[]
	/** ISO instant of the oldest answer used. */
	fetched_at: string
}

/** What our BFF returns: the API list plus when it was read. */
export interface RatesReading extends ApiRatesList {
	/** ISO instant at which the server got the list from the API. */
	fetched_at: string
}
