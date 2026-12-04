import React, { useCallback } from 'react'
import { useJsonWorker } from '../../hooks/useJsonWorker'
import { ToastData } from '../ui/Toast'
import { SIZE_FORMAT_LIMIT, SIZE_MAX, MB } from '../../constants'
import { EditorRefs } from './useEditorRefs'
import { Mode } from '../Editor/EditorToolbar'

export interface UseFileUploadDeps {
	send: ReturnType<typeof useJsonWorker>
	showToast: (type: ToastData['type'], message: string, duration?: number) => void
	refs: EditorRefs
	modeRef: React.MutableRefObject<Mode>
	setLoading: (b: boolean) => void
}

export function useFileUpload(deps: UseFileUploadDeps) {
	const { send, showToast, refs, modeRef, setLoading } = deps

	return useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0]
		if (!file) return
		const isJson = modeRef.current === 'json'
		const nameLower = file.name.toLowerCase()
		const isAllowed = isJson
			? (file.type === 'application/json' || file.type === 'text/json' || nameLower.endsWith('.json'))
			: (file.type === 'text/xml' || file.type === 'application/xml' || nameLower.endsWith('.xml'))

		if (!isAllowed) {
			showToast('error', `Please upload a ${modeRef.current.toUpperCase()} file`)
			e.target.value = ''
			return
		}
		if (file.size > SIZE_MAX) {
			showToast('error', `File too large (${(file.size / MB).toFixed(1)} MB). Maximum is ${SIZE_MAX / MB} MB.`)
			e.target.value = ''
			return
		}

		setLoading(true)
		try {
			const text = await file.text()
			if (file.size > SIZE_FORMAT_LIMIT) {
				refs.updateEditorContent(text)
				showToast('success', 'File loaded. Click Format to indent.')
				return
			}
			if (isJson) {
				const res = await send({ type: 'format', text })
				if (!res.ok) { showToast('error', 'Uploaded file is not valid JSON'); return }
				if ('result' in res) refs.updateEditorContent(res.result)
			} else {
				const res = await send({ type: 'formatXml', text })
				const result = res.ok && 'result' in res ? res.result : text
				refs.updateEditorContent(result)
			}
		} catch {
			showToast('error', 'Failed to read file')
		} finally {
			setLoading(false)
			e.target.value = ''
		}
	}, [send, showToast, refs, modeRef, setLoading])
}
