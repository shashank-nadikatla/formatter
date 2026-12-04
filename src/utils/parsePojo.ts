/**
 * Java POJO `toString()` → JSON converter.
 *
 * Handles the kind of output produced by Lombok / IDE-generated `toString()`,
 * such as:
 *   User(id=1, name=John, addresses=[Address(city=NY)])
 *   User{id=1, name=John, addresses=[{city=NY}]}
 *
 * Strategy: a small recursive-descent parser that opportunistically delegates
 * to `JSON.parse` whenever it encounters a balanced `{...}` or `[...]` block
 * that is already valid JSON, falling back to POJO-style `key=value` parsing
 * otherwise.
 */

type ParseState = { pos: number }

const CLASS_PREFIX = /^[A-Za-z_$][A-Za-z0-9_$]*(\.[A-Za-z_$][A-Za-z0-9_$]*)*/

export function parsePojoToJson(input: string): string {
	const stripped = stripClassPrefix(input.trim())
	const result = parsePojo(stripped, { pos: 0 })
	return JSON.stringify(result, null, 2)
}

function stripClassPrefix(text: string): string {
	const match = text.match(CLASS_PREFIX)
	if (!match) return text
	const afterName = text.slice(match[0].length)
	if (afterName.startsWith('{')) return afterName
	if (afterName.startsWith('(') && afterName.endsWith(')')) {
		return '{' + afterName.slice(1, -1) + '}'
	}
	return text
}

export function parsePojo(text: string, state: ParseState): unknown {
	skipWs(text, state)
	const ch = text[state.pos]

	// Object: {key=value, ...} or actual JSON object
	if (ch === '{') {
		const jsonResult = tryJsonFromPos(text, state)
		if (jsonResult !== undefined) return jsonResult

		state.pos++ // skip {
		const obj: Record<string, unknown> = {}
		while (state.pos < text.length) {
			skipWs(text, state)
			if (text[state.pos] === '}') { state.pos++; break }
			if (text[state.pos] === ',') { state.pos++; continue }

			const keyStart = state.pos
			while (state.pos < text.length && text[state.pos] !== '=' && text[state.pos] !== '}') state.pos++
			const key = text.slice(keyStart, state.pos).trim()
			if (text[state.pos] === '=') state.pos++

			obj[key] = parsePojo(text, state)
		}
		return obj
	}

	// Array: [val, val, ...]
	if (ch === '[') {
		const jsonResult = tryJsonFromPos(text, state)
		if (jsonResult !== undefined) return jsonResult

		state.pos++ // skip [
		const arr: unknown[] = []
		while (state.pos < text.length) {
			skipWs(text, state)
			if (text[state.pos] === ']') { state.pos++; break }
			if (text[state.pos] === ',') { state.pos++; continue }
			arr.push(parsePojo(text, state))
		}
		return arr
	}

	// Quoted string
	if (ch === '"' || ch === "'") {
		const quote = ch; state.pos++
		let str = ''
		while (state.pos < text.length && text[state.pos] !== quote) {
			if (text[state.pos] === '\\') { state.pos++; str += text[state.pos] }
			else str += text[state.pos]
			state.pos++
		}
		state.pos++ // skip closing quote
		return str
	}

	// Unquoted value: read until , } ] or end
	let raw = ''
	let depth = 0
	while (state.pos < text.length) {
		const c = text[state.pos]
		if (c === '{' || c === '[') depth++
		if (c === '}' || c === ']') { if (depth === 0) break; depth-- }
		if (c === ',' && depth === 0) break
		raw += c
		state.pos++
	}
	raw = raw.trim()

	const nestedBrace = raw.match(/^[A-Za-z_$][A-Za-z0-9_$.]*(\{[\s\S]*\})$/)
	if (nestedBrace) return parsePojo(nestedBrace[1], { pos: 0 })

	const nestedParen = raw.match(/^[A-Za-z_$][A-Za-z0-9_$.]*\(([\s\S]*)\)$/)
	if (nestedParen) return parsePojo('{' + nestedParen[1] + '}', { pos: 0 })

	if (raw === 'null') return null
	if (raw === 'true') return true
	if (raw === 'false') return false
	const num = Number(raw)
	if (!isNaN(num) && raw !== '') return num
	return raw
}

/** Try to JSON.parse a balanced {} or [] substring starting at state.pos. */
export function tryJsonFromPos(text: string, state: ParseState): unknown | undefined {
	const start = state.pos
	const open = text[start]
	const close = open === '{' ? '}' : ']'
	let depth = 0
	let inStr = false
	let esc = false
	let i = start

	while (i < text.length) {
		const c = text[i]
		if (esc) { esc = false; i++; continue }
		if (c === '\\' && inStr) { esc = true; i++; continue }
		if (c === '"') { inStr = !inStr; i++; continue }
		if (!inStr) {
			if (c === open) depth++
			else if (c === close) { depth--; if (depth === 0) { i++; break } }
		}
		i++
	}

	const substr = text.slice(start, i)
	try {
		const parsed = JSON.parse(substr)
		state.pos = i
		return parsed
	} catch {
		return undefined
	}
}

function skipWs(text: string, state: ParseState) {
	while (state.pos < text.length && /\s/.test(text[state.pos])) state.pos++
}
