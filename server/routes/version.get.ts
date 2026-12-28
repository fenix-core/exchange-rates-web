// Release identity for quick verification: curl /version
export default defineEventHandler((event) => {
	setHeader(event, 'cache-control', 'no-store')
	return readBuildInfo()
})
