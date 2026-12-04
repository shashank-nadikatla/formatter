/**
 * Converts a JSON value to YAML string.
 * No external dependencies — handles objects, arrays, strings, numbers, booleans, null.
 */
export function jsonToYaml(value: unknown, indent = 0): string {
	const pad = '  '.repeat(indent)

	if (value === null || value === undefined) return 'null'
	if (typeof value === 'boolean') return value ? 'true' : 'false'
	if (typeof value === 'number') return String(value)

	if (typeof value === 'string') {
		// Strings that need quoting: empty, contain special chars, look like numbers/booleans
		if (
			value === '' ||
			value === 'true' || value === 'false' ||
			value === 'null' || value === 'yes' || value === 'no' ||
			value === 'on' || value === 'off' ||
			/^[\d.eE+\-]+$/.test(value) ||
			/[:#{}[\],&*?|>!%@`'"]/.test(value) ||
			value.includes('\n') ||
			value.startsWith(' ') || value.endsWith(' ')
		) {
			// Use double quotes with escaping
			const escaped = value
				.replace(/\\/g, '\\\\')
				.replace(/"/g, '\\"')
				.replace(/\n/g, '\\n')
				.replace(/\t/g, '\\t')
			return `"${escaped}"`
		}
		return value
	}

	if (Array.isArray(value)) {
		if (value.length === 0) return '[]'
		const lines: string[] = []
		for (const item of value) {
			if (item !== null && typeof item === 'object') {
				const inner = jsonToYaml(item, indent + 1)
				if (!Array.isArray(item)) {
					lines.push(`${pad}- ${inner.trimStart()}`)
				} else {
					lines.push(`${pad}-\n${inner}`)
				}
			} else {
				lines.push(`${pad}- ${jsonToYaml(item, indent + 1)}`)
			}
		}
		return lines.join('\n')
	}

	if (typeof value === 'object') {
		const entries = Object.entries(value as Record<string, unknown>)
		if (entries.length === 0) return '{}'
		const lines: string[] = []
		for (const [key, val] of entries) {
			// Quote keys that need it
			const safeKey = /^[a-zA-Z_][a-zA-Z0-9_.\-]*$/.test(key) ? key : `"${key}"`
			if (val !== null && typeof val === 'object') {
				const inner = jsonToYaml(val, indent + 1)
				if ((Array.isArray(val) && val.length === 0) || (!Array.isArray(val) && Object.keys(val as object).length === 0)) {
					lines.push(`${pad}${safeKey}: ${inner}`)
				} else {
					lines.push(`${pad}${safeKey}:\n${inner}`)
				}
			} else {
				lines.push(`${pad}${safeKey}: ${jsonToYaml(val, indent + 1)}`)
			}
		}
		return lines.join('\n')
	}

	return String(value)
}
