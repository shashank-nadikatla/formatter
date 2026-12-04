type XmlToken =
	| { kind: 'pi'; value: string }
	| { kind: 'comment'; value: string }
	| { kind: 'cdata'; value: string }
	| { kind: 'doctype'; value: string }
	| { kind: 'close'; value: string }
	| { kind: 'self'; value: string }
	| { kind: 'open'; value: string }
	| { kind: 'text'; value: string }

function normalizeTagWhitespace(tag: string): string {
	let out = ''
	let inQuote: string | null = null
	let prevSpace = false

	for (let i = 0; i < tag.length; i++) {
		const ch = tag[i]
		if (inQuote) {
			out += ch
			if (ch === inQuote) inQuote = null
		} else if (ch === '"' || ch === "'") {
			inQuote = ch
			prevSpace = false
			out += ch
		} else if (/\s/.test(ch)) {
			if (!prevSpace) {
				out += ' '
				prevSpace = true
			}
		} else {
			prevSpace = false
			out += ch
		}
	}

	return out.replace(/\s+(\/?>)$/, '$1')
}

function tokenize(xml: string): XmlToken[] {
	const tokens: XmlToken[] = []
	let i = 0
	const len = xml.length

	while (i < len) {
		if (xml[i] === '<') {
			if (xml.startsWith('<!--', i)) {
				const end = xml.indexOf('-->', i + 4)
				const j = end === -1 ? len : end + 3
				tokens.push({ kind: 'comment', value: xml.slice(i, j) })
				i = j
			} else if (xml.startsWith('<![CDATA[', i)) {
				const end = xml.indexOf(']]>', i + 9)
				const j = end === -1 ? len : end + 3
				tokens.push({ kind: 'cdata', value: xml.slice(i, j) })
				i = j
			} else if (xml.startsWith('<?', i)) {
				const end = xml.indexOf('?>', i + 2)
				const j = end === -1 ? len : end + 2
				tokens.push({ kind: 'pi', value: xml.slice(i, j) })
				i = j
			} else if (xml.slice(i, i + 9).toUpperCase() === '<!DOCTYPE') {
				let j = i + 9
				let inBracket = false
				let inQuote: string | null = null
				while (j < len) {
					const ch = xml[j]
					if (inQuote) {
						if (ch === inQuote) inQuote = null
					} else if (ch === '"' || ch === "'") {
						inQuote = ch
					} else if (ch === '[') {
						inBracket = true
					} else if (ch === ']') {
						inBracket = false
					} else if (ch === '>' && !inBracket) {
						j++
						break
					}
					j++
				}
				tokens.push({ kind: 'doctype', value: xml.slice(i, j) })
				i = j
			} else {
				let j = i + 1
				while (j < len) {
					if (xml[j] === '"' || xml[j] === "'") {
						const quote = xml[j++]
						while (j < len && xml[j] !== quote) j++
						j++
					} else if (xml[j] === '>') {
						j++
						break
					} else {
						j++
					}
				}
				const rawTag = normalizeTagWhitespace(xml.slice(i, j))
				if (rawTag.startsWith('</')) {
					tokens.push({ kind: 'close', value: rawTag })
				} else if (rawTag.endsWith('/>')) {
					tokens.push({ kind: 'self', value: rawTag })
				} else {
					tokens.push({ kind: 'open', value: rawTag })
				}
				i = j
			}
		} else {
			const nextLt = xml.indexOf('<', i)
			const j = nextLt === -1 ? len : nextLt
			const text = xml.slice(i, j).trim()
			if (text) {
				tokens.push({ kind: 'text', value: text })
			}
			i = j
		}
	}

	return tokens
}

export function formatXml(xml: string, indentSize = 2): string {
	const trimmed = xml.trim()
	if (!trimmed) return ''

	const tokens = tokenize(trimmed)
	const pad = ' '.repeat(indentSize)
	let depth = 0
	const lines: string[] = []

	for (let i = 0; i < tokens.length; i++) {
		const token = tokens[i]
		const indent = pad.repeat(depth)

		if (
			token.kind === 'pi' ||
			token.kind === 'comment' ||
			token.kind === 'cdata' ||
			token.kind === 'doctype' ||
			token.kind === 'self'
		) {
			lines.push(indent + token.value)
		} else if (token.kind === 'close') {
			depth = Math.max(0, depth - 1)
			lines.push(pad.repeat(depth) + token.value)
		} else if (token.kind === 'open') {
			const next1 = tokens[i + 1]
			const next2 = tokens[i + 2]

			if (next1?.kind === 'close') {
				lines.push(indent + token.value + next1.value)
				i += 1
			} else if (
				next1?.kind === 'text' &&
				!next1.value.includes('\n') &&
				next2?.kind === 'close'
			) {
				lines.push(indent + token.value + next1.value + next2.value)
				i += 2
			} else {
				lines.push(indent + token.value)
				depth += 1
			}
		} else {
			lines.push(indent + token.value)
		}
	}

	return lines.join('\n')
}
