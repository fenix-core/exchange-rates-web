import { readFileSync } from 'node:fs'

export interface BuildInfo {
	version: string
	buildDate: string
}

/** Written by the Dockerfile from the release tag. */
export const BUILD_INFO_PATH = '/etc/app-build-info.json'

/**
 * Release this image was built from. Read from a file and not from the
 * environment: recreating a container can carry over the variables of the
 * previous one, which would keep reporting the old release.
 */
export function readBuildInfo(path = BUILD_INFO_PATH): BuildInfo {
	let saved: Partial<BuildInfo> = {}
	try {
		saved = JSON.parse(readFileSync(path, 'utf8'))
	}
	catch {
		// No file outside the image (`pnpm dev`, local build).
	}
	return { version: saved.version || '0.0.1-dev', buildDate: saved.buildDate || '' }
}
