/**
 * Postman-style "dumb" JSON formatter.
 *
 * Walks the raw text character-by-character and adds indentation based on
 * structural characters ({, }, [, ], :, ,) while respecting string boundaries.
 *
 * This does NOT parse or repair the JSON — it formats whatever is there as-is,
 * preserving errors exactly like Postman's Beautify button.
 */
export function formatJsonRaw(text: string): string {
	const indent = '  '
	// Pre-compute up to 64 levels of indentation; each indent string is reused
	// as a single ref instead of allocating with .repeat() at every structural token.
	const indents: string[] = ['']
	const getIndent = (d: number): string => {
		while (indents.length <= d) indents.push(indents[indents.length - 1] + indent)
		return indents[d]
	}

	const len = text.length
	// Single contiguous output buffer joined once at the end, avoiding the
	// O(N²) worst-case of repeated string concatenation in the hot loop.
	const out: string[] = []
	let depth = 0
	let inString = false
	let escaped = false
	let i = 0

	while (i < len) {
		const ch = text[i]
		if (ch !== ' ' && ch !== '\t' && ch !== '\n' && ch !== '\r') break
		i++
	}

	for (; i < len; i++) {
		const ch = text[i]

		if (escaped) {
			out.push(ch)
			escaped = false
			continue
		}

		if (ch === '\\' && inString) {
			out.push(ch)
			escaped = true
			continue
		}

		if (ch === '"') {
			out.push(ch)
			inString = !inString
			continue
		}

		if (inString) {
			out.push(ch)
			continue
		}

		switch (ch) {
			case '{':
			case '[':
				depth++
				out.push(ch, '\n', getIndent(depth))
				while (i + 1 < len && isWhitespace(text[i + 1])) i++
				break

			case '}':
			case ']':
				depth = depth > 0 ? depth - 1 : 0
				out.push('\n', getIndent(depth), ch)
				while (i + 1 < len && isWhitespace(text[i + 1])) i++
				break

			case ',':
				out.push(ch, '\n', getIndent(depth))
				while (i + 1 < len && isWhitespace(text[i + 1])) i++
				break

			case ':':
				out.push(': ')
				while (i + 1 < len && isWhitespace(text[i + 1])) i++
				break

			case ' ':
			case '\t':
			case '\n':
			case '\r':
				break

			default:
				out.push(ch)
				break
		}
	}

	return out.join('')
}

function isWhitespace(ch: string): boolean {
	return ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r'
}
