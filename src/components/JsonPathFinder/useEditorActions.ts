import { useCallback } from 'react'
import { useJsonWorker } from '../../hooks/useJsonWorker'
import { SearchMatch } from '../../utils/findPaths'
import { ToastData } from '../ui/Toast'
import { TOAST_VALIDATE_MS } from '../../constants'
import { EditorRefs } from './useEditorRefs'

export type EditorWorkerReq =
	| { type: 'parse' }
	| { type: 'format' }
	| { type: 'compact' }
	| { type: 'sort'; order: 'asc' | 'desc' }
	| { type: 'formatXml' }
	| { type: 'compactXml' }
	| { type: 'validateXml' }

interface RunOptions {
	successToast: string
	errorToast?: string
}

export interface UseEditorActionsDeps {
	send: ReturnType<typeof useJsonWorker>
	showToast: (type: ToastData['type'], message: string, duration?: number) => void
	refs: EditorRefs
	setEditorError: (s: string) => void
	setLoading: (b: boolean) => void
	resultKey: string
	setResultMatches: (m: SearchMatch[]) => void
	setExpandedIdx: (i: number | null) => void
}

/**
 * Centralises the worker-driven editor mutation/validation pipeline plus the
 * mode-specific JSON/XML action handlers. The shell only needs to bind these
 * to the toolbar.
 */
export function useEditorActions(deps: UseEditorActionsDeps) {
	const { send, showToast, refs, setEditorError, setLoading, resultKey, setResultMatches, setExpandedIdx } = deps

	const runEditorMutation = useCallback(async (
		req: EditorWorkerReq,
		{ successToast, errorToast }: RunOptions,
	): Promise<string | null> => {
		const text = refs.syncTextRef()
		setLoading(true)
		try {
			const res = await send({ ...req, text })
			if (res.ok && 'result' in res) {
				refs.updateEditorContent(res.result)
				setEditorError('')
				showToast('success', successToast)
				return res.result
			}
			if (!res.ok) {
				setEditorError(res.error)
				if (errorToast) showToast('error', errorToast)
			}
			return null
		} finally {
			setLoading(false)
		}
	}, [refs, send, showToast, setEditorError, setLoading])

	const runEditorValidate = useCallback(async (
		req: EditorWorkerReq,
		{ successToast, errorToast }: RunOptions,
	): Promise<boolean> => {
		const text = refs.syncTextRef()
		setLoading(true)
		try {
			const res = await send({ ...req, text })
			if (res.ok) {
				setEditorError('')
				showToast('success', successToast, TOAST_VALIDATE_MS)
				return true
			}
			setEditorError(res.error)
			if (errorToast) showToast('error', errorToast)
			return false
		} finally {
			setLoading(false)
		}
	}, [refs, send, showToast, setEditorError, setLoading])

	const handleJsonAction = useCallback(async (
		action: 'format' | 'sort' | 'compact' | 'validate',
		order?: 'asc' | 'desc',
	) => {
		if (action === 'validate') {
			await runEditorValidate({ type: 'parse' }, { successToast: 'Valid JSON', errorToast: 'Invalid JSON' })
			return
		}

		if (action === 'format') {
			const text = refs.syncTextRef()
			setLoading(true)
			let formattedResult: string | null = null
			try {
				const parseRes = await send({ type: 'parse', text })
				if (parseRes.ok && 'result' in parseRes) {
					refs.updateEditorContent(parseRes.result)
					setEditorError('')
					showToast('success', 'Valid JSON · Formatted')
					formattedResult = parseRes.result
				} else if (!parseRes.ok) {
					const rawRes = await send({ type: 'format', text })
					if (rawRes.ok && 'result' in rawRes) {
						refs.updateEditorContent(rawRes.result)
					}
					setEditorError(parseRes.error)
					showToast('error', 'Invalid JSON')
				}
			} finally {
				setLoading(false)
			}

			if (formattedResult && resultKey) {
				const findRes = await send({ type: 'find', text: formattedResult, key: resultKey })
				if (findRes.ok && findRes.type === 'find' && 'matches' in findRes) {
					setResultMatches(findRes.matches)
					setExpandedIdx(null)
				} else if (!findRes.ok) {
					setResultMatches([])
					setExpandedIdx(null)
					showToast('error', findRes.error)
				}
			}
			return
		}

		let req: EditorWorkerReq
		let successToast: string
		if (action === 'sort') {
			if (!order) return
			req = { type: 'sort', order }
			successToast = 'Sorted'
		} else {
			req = { type: action }
			successToast = 'Compacted'
		}

		const result = await runEditorMutation(req, { successToast, errorToast: 'Invalid JSON' })

		if (result && resultKey) {
			const findRes = await send({ type: 'find', text: result, key: resultKey })
			if (findRes.ok && findRes.type === 'find' && 'matches' in findRes) {
				setResultMatches(findRes.matches)
				setExpandedIdx(null)
			} else if (!findRes.ok) {
				setResultMatches([])
				setExpandedIdx(null)
				showToast('error', findRes.error)
			}
		}
	}, [runEditorMutation, runEditorValidate, send, resultKey, setResultMatches, setExpandedIdx, showToast])

	const handleXmlFormat = useCallback(async () => {
		const text = refs.syncTextRef()
		setLoading(true)
		try {
			const [valRes, fmtRes] = await Promise.all([
				send({ type: 'validateXml', text }),
				send({ type: 'formatXml', text }),
			])
			if (fmtRes.ok && 'result' in fmtRes) {
				refs.updateEditorContent(fmtRes.result)
			}
			if (valRes.ok) {
				setEditorError('')
				showToast('success', 'Valid XML · Formatted')
			} else {
				setEditorError(valRes.error)
				showToast('error', 'Invalid XML')
			}
		} finally {
			setLoading(false)
		}
	}, [refs, send, setEditorError, setLoading, showToast])

	const handleXmlCompact = useCallback(
		() => { void runEditorMutation({ type: 'compactXml' }, { successToast: 'XML Compacted' }) },
		[runEditorMutation],
	)

	const handleXmlValidate = useCallback(
		() => { void runEditorValidate({ type: 'validateXml' }, { successToast: 'Valid XML', errorToast: 'Invalid XML' }) },
		[runEditorValidate],
	)

	return {
		runEditorMutation,
		runEditorValidate,
		handleJsonAction,
		handleXmlFormat,
		handleXmlCompact,
		handleXmlValidate,
	}
}
