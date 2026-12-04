/**
 * Worker-safe XML well-formedness validator.
 *
 * Walks the document character-by-character so that constructs which break
 * naive regex parsers are handled correctly:
 *   - <!-- comments -->         (may contain `<` and `>`)
 *   - <![CDATA[ ... ]]>          (may contain `<` and `>`)
 *   - <?xml ... ?>               processing instructions
 *   - <!DOCTYPE ...>             declarations
 *   - attribute values with `>`  (e.g. attr="a > b")
 *
 * Returns null on success, or a human-readable error string with a 1-based
 * line/column.
 */
export function validateXml(xml: string): string | null {
	const len = xml.length
	if (len === 0) return 'Empty XML'

	const stack: { name: string; line: number; col: number }[] = []
	let foundRoot = false
	let line = 1
	let col = 1
	let i = 0

	const fail = (msg: string, atLine = line, atCol = col): string =>
		`${msg} (line ${atLine}, col ${atCol})`

	const advance = (n = 1) => {
		for (let k = 0; k < n; k++) {
			if (xml[i] === '\n') { line++; col = 1 } else { col++ }
			i++
		}
	}

	while (i < len) {
		const ch = xml[i]

		if (ch !== '<') {
			advance()
			continue
		}

		const tagLine = line
		const tagCol = col
		const next = xml[i + 1]

		// ── Comment: <!-- ... --> ──
		if (next === '!' && xml.startsWith('<!--', i)) {
			advance(4)
			const end = xml.indexOf('-->', i)
			if (end === -1) return fail('Unterminated comment <!--', tagLine, tagCol)
			advance(end - i + 3)
			continue
		}

		// ── CDATA: <![CDATA[ ... ]]> ──
		if (next === '!' && xml.startsWith('<![CDATA[', i)) {
			advance(9)
			const end = xml.indexOf(']]>', i)
			if (end === -1) return fail('Unterminated CDATA section', tagLine, tagCol)
			advance(end - i + 3)
			continue
		}

		// ── DOCTYPE / other declarations: <!...> ──
		if (next === '!') {
			advance(2)
			let bracketDepth = 0
			while (i < len) {
				const c = xml[i]
				if (c === '[') bracketDepth++
				else if (c === ']') bracketDepth--
				else if (c === '>' && bracketDepth <= 0) { advance(); break }
				advance()
			}
			continue
		}

		// ── Processing instruction: <?...?> ──
		if (next === '?') {
			advance(2)
			const end = xml.indexOf('?>', i)
			if (end === -1) return fail('Unterminated processing instruction <?', tagLine, tagCol)
			advance(end - i + 2)
			continue
		}

		// ── Closing tag: </name> ──
		if (next === '/') {
			advance(2)
			const nameStart = i
			while (i < len && !isTagNameTerminator(xml[i])) advance()
			const name = xml.slice(nameStart, i)
			if (!isValidName(name)) return fail(`Invalid closing tag name "${name}"`, tagLine, tagCol)
			while (i < len && /\s/.test(xml[i])) advance()
			if (xml[i] !== '>') return fail(`Expected ">" to close </${name}>`, tagLine, tagCol)
			advance() // consume '>'
			if (stack.length === 0) return fail(`Unexpected closing tag </${name}>`, tagLine, tagCol)
			const top = stack.pop()!
			if (top.name !== name) {
				return fail(
					`Mismatched tag: expected </${top.name}> (opened at line ${top.line}, col ${top.col}), found </${name}>`,
					tagLine, tagCol,
				)
			}
			continue
		}

		// ── Opening (or self-closing) tag: <name attr="..."[/]> ──
		advance() // consume '<'
		const nameStart = i
		while (i < len && !isTagNameTerminator(xml[i])) advance()
		const name = xml.slice(nameStart, i)
		if (!isValidName(name)) return fail(`Invalid tag name "${name}"`, tagLine, tagCol)

		// Walk attributes, respecting quoted values.
		let selfClosing = false
		while (i < len) {
			while (i < len && /\s/.test(xml[i])) advance()
			if (i >= len) return fail(`Unterminated tag <${name}>`, tagLine, tagCol)
			const c = xml[i]
			if (c === '/') {
				selfClosing = true
				advance()
				while (i < len && /\s/.test(xml[i])) advance()
				if (xml[i] !== '>') return fail(`Expected ">" after "/" in <${name}/>`, tagLine, tagCol)
				advance()
				break
			}
			if (c === '>') { advance(); break }
			// Otherwise this is an attribute. Read attr name.
			const attrStart = i
			while (i < len && xml[i] !== '=' && !/\s/.test(xml[i]) && xml[i] !== '>' && xml[i] !== '/') advance()
			const attrName = xml.slice(attrStart, i)
			if (!attrName) return fail(`Malformed attribute in <${name}>`, tagLine, tagCol)
			while (i < len && /\s/.test(xml[i])) advance()
			if (xml[i] !== '=') {
				// HTML-style boolean attribute is not allowed in XML.
				return fail(`Attribute "${attrName}" missing value in <${name}>`, tagLine, tagCol)
			}
			advance() // consume '='
			while (i < len && /\s/.test(xml[i])) advance()
			const quote = xml[i]
			if (quote !== '"' && quote !== "'") {
				return fail(`Unquoted attribute value for "${attrName}" in <${name}>`, tagLine, tagCol)
			}
			advance() // opening quote
			while (i < len && xml[i] !== quote) advance()
			if (i >= len) return fail(`Unterminated attribute value for "${attrName}" in <${name}>`, tagLine, tagCol)
			advance() // closing quote
		}

		foundRoot = true
		if (!selfClosing) stack.push({ name, line: tagLine, col: tagCol })
	}

	if (!foundRoot) return 'No XML tags found'
	if (stack.length > 0) {
		const top = stack[stack.length - 1]
		return `Unclosed tag <${top.name}> (opened at line ${top.line}, col ${top.col})`
	}
	return null
}

function isTagNameTerminator(ch: string): boolean {
	return ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === '>' || ch === '/'
}

function isValidName(name: string): boolean {
	// Simplified XML Name production: starts with letter / underscore / colon,
	// continues with letters, digits, '.', '-', '_', ':'.
	return /^[A-Za-z_:][A-Za-z0-9_.\-:]*$/.test(name)
}
