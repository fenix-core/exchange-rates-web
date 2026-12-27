// `swr` routes are cached by Nitro, but the headers it sends also let browsers
// reuse their own copy (a heuristic lifetime, or `max-age` after a 304), so a
// visitor could keep seeing old rates. Browsers must ask the server every time;
// Nitro's cache still answers, and shared caches keep the same window.
export default defineNitroPlugin((nitroApp) => {
	nitroApp.hooks.hook('request', (event) => {
		if (pageCacheControl(getRouteRules(event).cache)) {
			// Nitro answers a 304 before `beforeResponse`, with its own headers.
			delete event.node.req.headers['if-none-match']
			delete event.node.req.headers['if-modified-since']
		}
	})
	nitroApp.hooks.hook('beforeResponse', (event) => {
		const cacheControl = pageCacheControl(getRouteRules(event).cache)
		if (cacheControl && getResponseStatus(event) === 200) {
			setHeader(event, 'cache-control', cacheControl)
		}
	})
})
