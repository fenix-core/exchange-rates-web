import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { readBuildInfo } from '../server/utils/build-info'

const folder = mkdtempSync(join(tmpdir(), 'build-info-'))
afterAll(() => rmSync(folder, { recursive: true }))

function saved(content: string): string {
	const path = join(folder, 'info.json')
	writeFileSync(path, content)
	return path
}

describe('readBuildInfo', () => {
	it('reports the release written in the image', () => {
		const info = { version: '0.0.008', buildDate: '2026-12-28T04:30:00Z' }
		expect(readBuildInfo(saved(JSON.stringify(info)))).toEqual(info)
	})

	it('reports a development version without a file or a readable one', () => {
		const development = { version: '0.0.1-dev', buildDate: '' }
		expect(readBuildInfo(join(folder, 'missing.json'))).toEqual(development)
		expect(readBuildInfo(saved('not json'))).toEqual(development)
	})
})
