import { findPathsByKey, tryParseJson, normalizeKey, JsonValue, SearchMatch } from '../utils/findPaths'
import { formatXml } from '../utils/formatXml'
import { formatJsonRaw } from '../utils/formatJsonRaw'
import { jsonToYaml } from '../utils/jsonToYaml'
import { xmlToJson } from '../utils/xmlToJson'
import { validateXml } from '../utils/validateXml'

export type WorkerRequest =
	| { id: number; type: 'parse';       text: string }
	| { id: number; type: 'format';      text: string }
	| { id: number; type: 'compact';     text: string }
	| { id: number; type: 'sort';        text: string; order: 'asc' | 'desc' }
	| { id: number; type: 'find';        text: string; key: string }
	| { id: number; type: 'formatXml';   text: string }
	| { id: number; type: 'compactXml';  text: string }
	| { id: number; type: 'validateXml'; text: string }
	| { id: number; type: 'toYaml';      text: string }
	| { id: number; type: 'xmlToJson';   text: string }

export type RequestType = WorkerRequest['type']
type FindType = 'find'
type ResultType = Exclude<RequestType, FindType>

export type WorkerResponse =
	| { id: number; ok: true;  type: FindType;    matches: SearchMatch[] }
	| { id: number; ok: true;  type: ResultType;  result: string }
	| { id: number; ok: false; type: RequestType; error: string }

type RequestOf<T extends RequestType> = Extract<WorkerRequest, { type: T }>

type Outcome =
	| { ok: true;  result: string }
	| { ok: true;  matches: SearchMatch[] }
	| { ok: false; error: string }

type Handler<T extends RequestType> = (req: RequestOf<T>) => Outcome

type Result<T, E> = { ok: true; value: T } | { ok: false; error: E }

function parseJsonResult(text: string): Result<JsonValue, string> {
	const [val, err] = tryParseJson(text)
	if (val === null) return { ok: false, error: err || 'Invalid JSON' }
	return { ok: true, value: val }
}

function sortObjectKeys(value: JsonValue, order: 'asc' | 'desc'): JsonValue {
	if (value === null || typeof value !== 'object') return value
	if (Array.isArray(value)) return value.map(v => sortObjectKeys(v, order))
	const keys = Object.keys(value).sort((a, b) =>
		order === 'asc' ? a.localeCompare(b) : b.localeCompare(a),
	)
	return Object.fromEntries(
		keys.map(k => [k, sortObjectKeys((value as Record<string, JsonValue>)[k], order)]),
	)
}

const handlers: { [T in RequestType]: Handler<T> } = {
	parse: (req) => {
		const r = parseJsonResult(req.text)
		return r.ok ? { ok: true, result: JSON.stringify(r.value, null, 2) } : { ok: false, error: r.error }
	},

	format: (req) => {
		const r = parseJsonResult(req.text)
		return r.ok
			? { ok: true, result: JSON.stringify(r.value, null, 2) }
			: { ok: true, result: formatJsonRaw(req.text) }
	},

	compact: (req) => {
		const r = parseJsonResult(req.text)
		return r.ok ? { ok: true, result: JSON.stringify(r.value) } : { ok: false, error: r.error }
	},

	sort: (req) => {
		const r = parseJsonResult(req.text)
		return r.ok
			? { ok: true, result: JSON.stringify(sortObjectKeys(r.value, req.order), null, 2) }
			: { ok: false, error: r.error }
	},

	find: (req) => {
		const key = normalizeKey(req.key)
		const r = parseJsonResult(req.text)
		return r.ok
			? { ok: true, matches: findPathsByKey(r.value, key) }
			: { ok: false, error: r.error }
	},

	formatXml: (req) => ({ ok: true, result: formatXml(req.text) }),

	compactXml: (req) => ({
		ok: true,
		result: req.text.replace(/>\s+</g, '><').trim(),
	}),

	validateXml: (req) => {
		const text = req.text.trim()
		if (!text) return { ok: false, error: 'Empty XML' }
		const err = validateXml(text)
		return err ? { ok: false, error: err } : { ok: true, result: text }
	},

	toYaml: (req) => {
		const r = parseJsonResult(req.text)
		return r.ok
			? { ok: true, result: jsonToYaml(r.value) }
			: { ok: false, error: 'Invalid JSON — cannot convert to YAML' }
	},

	xmlToJson: (req) => {
		const text = req.text.trim()
		if (!text) return { ok: false, error: 'Empty XML' }
		const xmlErr = validateXml(text)
		if (xmlErr) return { ok: false, error: xmlErr }
		try {
			return { ok: true, result: xmlToJson(text) }
		} catch (ex) {
			const msg = ex instanceof Error ? ex.message : 'Failed to convert XML to JSON'
			return { ok: false, error: msg }
		}
	},
}

self.onmessage = (e: MessageEvent<WorkerRequest>) => {
	const req = e.data
	try {
		const handler = handlers[req.type] as (r: WorkerRequest) => Outcome
		const outcome = handler(req)

		if ('matches' in outcome) {
			const response: WorkerResponse = { id: req.id, ok: true, type: 'find', matches: outcome.matches }
			self.postMessage(response)
		} else if (outcome.ok) {
			const response: WorkerResponse = {
				id: req.id,
				ok: true,
				type: req.type as ResultType,
				result: outcome.result,
			}
			self.postMessage(response)
		} else {
			const response: WorkerResponse = { id: req.id, ok: false, type: req.type, error: outcome.error }
			self.postMessage(response)
		}
	} catch (ex: unknown) {
		const message = ex instanceof Error ? ex.message : 'Unknown error'
		self.postMessage({ id: req.id, ok: false, type: req.type, error: message } satisfies WorkerResponse)
	}
}
