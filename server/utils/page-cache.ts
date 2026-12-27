// `cache-control` for a route cached by Nitro; undefined when it is not cached.
export function pageCacheControl(cache: { maxAge?: number } | false | undefined): string | undefined {
	return cache && cache.maxAge ? `public, max-age=0, s-maxage=${cache.maxAge}, must-revalidate` : undefined
}
