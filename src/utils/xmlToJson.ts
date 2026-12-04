export function xmlToJson(xml: string): string {
	const trimmed = xml.trim()
	if (!trimmed) return '{}'

	const result = parseNode(trimmed, { pos: 0 })
	return JSON.stringify(result, null, 2)
}

interface ParseState {
	pos: number
}

function parseNode(xml: string, state: ParseState): unknown {
	skipWhitespace(xml, state)

	while (state.pos < xml.length) {
		if (xml.startsWith('<?', state.pos)) {
			const end = xml.indexOf('?>', state.pos)
			state.pos = end === -1 ? xml.length : end + 2
			skipWhitespace(xml, state)
		} else if (xml.startsWith('<!--', state.pos)) {
			const end = xml.indexOf('-->', state.pos)
			state.pos = end === -1 ? xml.length : end + 3
			skipWhitespace(xml, state)
		} else if (xml.startsWith('<!', state.pos)) {
			const end = xml.indexOf('>', state.pos)
			state.pos = end === -1 ? xml.length : end + 1
			skipWhitespace(xml, state)
		} else {
			break
		}
	}

	if (state.pos >= xml.length || xml[state.pos] !== '<') {
		return {}
	}

	return parseElement(xml, state)
}

function parseElement(xml: string, state: ParseState): Record<string, unknown> {
	if (xml[state.pos] !== '<') return {}
	state.pos++

	const tagName = readTagName(xml, state)
	const attrs = readAttributes(xml, state)

	skipWhitespace(xml, state)

	if (xml[state.pos] === '/' && xml[state.pos + 1] === '>') {
		state.pos += 2
		return { [tagName]: buildLeafValue(attrs, '') }
	}

	if (xml[state.pos] === '>') state.pos++

	const children: Record<string, unknown[]> = {}
	let textContent = ''

	while (state.pos < xml.length) {
		skipWhitespace(xml, state)

		if (xml.startsWith('</', state.pos)) {
			state.pos += 2
			while (state.pos < xml.length && xml[state.pos] !== '>') state.pos++
			state.pos++
			break
		}

		if (xml.startsWith('<!--', state.pos)) {
			const end = xml.indexOf('-->', state.pos)
			state.pos = end === -1 ? xml.length : end + 3
			continue
		}

		if (xml.startsWith('<![CDATA[', state.pos)) {
			state.pos += 9
			const end = xml.indexOf(']]>', state.pos)
			if (end !== -1) {
				textContent += xml.slice(state.pos, end)
				state.pos = end + 3
			} else {
				state.pos = xml.length
			}
			continue
		}

		if (xml[state.pos] === '<') {
			const child = parseElement(xml, state)
			for (const [key, value] of Object.entries(child)) {
				if (!children[key]) children[key] = []
				children[key].push(value)
			}
			continue
		}

		const nextTag = xml.indexOf('<', state.pos)
		const raw = nextTag === -1 ? xml.slice(state.pos) : xml.slice(state.pos, nextTag)
		const text = decodeEntities(raw).trim()
		if (text) textContent += text
		state.pos = nextTag === -1 ? xml.length : nextTag
	}

	return { [tagName]: buildBranchValue(attrs, children, textContent) }
}

function buildLeafValue(
	attrs: Record<string, string>,
	textContent: string,
): unknown {
	const hasAttrs = Object.keys(attrs).length > 0
	if (!hasAttrs && !textContent) return null
	if (!hasAttrs) return textContent

	const inner: Record<string, unknown> = {}
	for (const [k, v] of Object.entries(attrs)) inner[`@${k}`] = v
	if (textContent) inner['#text'] = textContent
	return inner
}

function buildBranchValue(
	attrs: Record<string, string>,
	children: Record<string, unknown[]>,
	textContent: string,
): unknown {
	const hasChildren = Object.keys(children).length > 0
	const hasAttrs = Object.keys(attrs).length > 0

	if (!hasChildren && !hasAttrs) return textContent || null

	const inner: Record<string, unknown> = {}
	for (const [k, v] of Object.entries(attrs)) inner[`@${k}`] = v
	for (const [k, values] of Object.entries(children)) {
		inner[k] = values.length === 1 ? values[0] : values
	}
	if (textContent) inner['#text'] = textContent
	return inner
}

function readTagName(xml: string, state: ParseState): string {
	const start = state.pos
	while (state.pos < xml.length && isNameChar(xml[state.pos])) state.pos++
	return xml.slice(start, state.pos)
}

function readAttributes(xml: string, state: ParseState): Record<string, string> {
	const attrs: Record<string, string> = {}
	while (state.pos < xml.length) {
		skipWhitespace(xml, state)
		if (xml[state.pos] === '>' || xml[state.pos] === '/') break

		const name = readTagName(xml, state)
		if (!name) { state.pos++; continue }

		skipWhitespace(xml, state)
		if (xml[state.pos] === '=') {
			state.pos++
			skipWhitespace(xml, state)
			const quote = xml[state.pos]
			if (quote === '"' || quote === "'") {
				state.pos++
				const start = state.pos
				while (state.pos < xml.length && xml[state.pos] !== quote) state.pos++
				attrs[name] = decodeEntities(xml.slice(start, state.pos))
				state.pos++
			}
		} else {
			attrs[name] = 'true'
		}
	}
	return attrs
}

function skipWhitespace(xml: string, state: ParseState): void {
	while (state.pos < xml.length && isSpace(xml[state.pos])) state.pos++
}

function isSpace(ch: string): boolean {
	return ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r'
}

function isNameChar(ch: string): boolean {
	const c = ch.charCodeAt(0)
	return (c >= 48 && c <= 57)
		|| (c >= 65 && c <= 90)
		|| (c >= 97 && c <= 122)
		|| ch === '_' || ch === ':' || ch === '-' || ch === '.'
}

const ENTITY_MAP: Record<string, string> = {
	'&amp;': '&',
	'&lt;': '<',
	'&gt;': '>',
	'&quot;': '"',
	'&apos;': "'",
}

function decodeEntities(text: string): string {
	if (!text.includes('&')) return text
	return text.replace(/&(?:#x([0-9a-fA-F]+)|#(\d+)|[a-zA-Z]+);/g, (full, hex, dec) => {
		if (hex) return String.fromCodePoint(parseInt(hex, 16))
		if (dec) return String.fromCodePoint(parseInt(dec, 10))
		return ENTITY_MAP[full] ?? full
	})
}
