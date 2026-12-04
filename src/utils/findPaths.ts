export type JsonValue = string | number | boolean | null | JsonObject | JsonArray
export type JsonObject = { [key: string]: JsonValue }
export type JsonArray = JsonValue[]

export interface SearchMatch {
	path: string
	value: JsonValue
}

export function findPathsByKey(root: JsonValue, targetKey: string): SearchMatch[] {
	const matches: SearchMatch[] = []
	if (!targetKey) return matches

	// Iterative DFS using enter/exit markers and a single shared mutable
	// path-segment array. Each node touches the path exactly twice
	// (push on enter, pop on exit) so traversal is O(N). A path string
	// is only materialised — via segments.join('') — when we land on a
	// match, giving overall O(N + M·d) where M is the match count and
	// d is the depth.
	type Frame =
		| { kind: 'visit'; node: JsonValue; segment: string; isMatch: boolean }
		| { kind: 'exit' }

	const segments: string[] = []
	const stack: Frame[] = [{ kind: 'visit', node: root, segment: '', isMatch: false }]

	while (stack.length > 0) {
		const frame = stack.pop()!
		if (frame.kind === 'exit') {
			segments.pop()
			continue
		}

		const { node, segment, isMatch } = frame
		if (segment) segments.push(segment)
		if (isMatch) matches.push({ path: segments.join(''), value: node })

		if (node === null || typeof node !== 'object') {
			if (segment) segments.pop()
			continue
		}

		if (segment) stack.push({ kind: 'exit' })

		if (Array.isArray(node)) {
			for (let i = node.length - 1; i >= 0; i--) {
				stack.push({ kind: 'visit', node: node[i], segment: `[${i}]`, isMatch: false })
			}
		} else {
			const obj = node as JsonObject
			const keys = Object.keys(obj)
			const atRoot = segments.length === 0
			for (let i = keys.length - 1; i >= 0; i--) {
				const key = keys[i]
				stack.push({
					kind: 'visit',
					node: obj[key],
					segment: atRoot ? key : `.${key}`,
					isMatch: key === targetKey,
				})
			}
		}
	}

	return matches
}

export function tryParseJson(text: string): [JsonValue | null, string | null] {
	try {
		return [JSON.parse(text) as JsonValue, null]
	} catch (e) {
		const msg = e instanceof SyntaxError ? e.message : 'Invalid JSON'
		return [null, msg]
	}
}

export function normalizeKey(raw: string): string {
	let s = raw.trim()
	if (s.startsWith('"') && s.endsWith('"')) s = s.slice(1, -1)
	if (s.endsWith(':')) s = s.slice(0, -1)
	return s.trim()
}
