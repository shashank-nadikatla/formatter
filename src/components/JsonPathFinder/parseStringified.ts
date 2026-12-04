import { parsePojoToJson } from '../../utils/parsePojo'

export type ParseResult =
	| { ok: true;  result: string }
	| { ok: false; error: string }

export function parseStringified(rawInput: string): ParseResult {
	const text = rawInput.trim()
	if (!text) return { ok: false, error: 'Nothing to parse' }

	const attempts: Array<() => string> = [
		() => {
			const parsed = JSON.parse(text)
			if (typeof parsed === 'string') {
				try {
					return JSON.stringify(JSON.parse(parsed), null, 2)
				} catch { /* inner wasn't valid JSON; use outer */ }
			}
			return JSON.stringify(parsed, null, 2)
		},
		() => {
			const relaxed = text
				.replace(/(['"])?([a-zA-Z_$][a-zA-Z0-9_$]*)\1\s*:/g, '"$2":')
				.replace(/'([^'\\]*(?:\\.[^'\\]*)*)'/g, '"$1"')
				.replace(/,\s*([}\]])/g, '$1')
			return JSON.stringify(JSON.parse(relaxed), null, 2)
		},
		() => parsePojoToJson(text),
	]

	let lastError = ''
	for (const attempt of attempts) {
		try {
			return { ok: true, result: attempt() }
		} catch (ex) {
			lastError = ex instanceof Error ? ex.message : String(ex)
		}
	}

	return { ok: false, error: lastError ? `Could not convert: ${lastError}` : 'Could not convert to JSON' }
}
