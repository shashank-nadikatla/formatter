import React, { useCallback } from 'react'
import { OnMount } from '@monaco-editor/react'
import { Mode } from '../Editor/EditorToolbar'
import { EditorRefs } from './useEditorRefs'
import { EDITOR_SYNC_DEBOUNCE_MS, EDITOR_SYNC_MAX } from '../../constants'

export interface DocStats {
	bytes: number
	lines: number
}

export interface UseEditorMountDeps {
	refs: EditorRefs
	modeRef: React.MutableRefObject<Mode>
	setEditorError: (s: string) => void
	handleJsonAction: (action: 'format' | 'sort' | 'compact' | 'validate', order?: 'asc' | 'desc') => void
	handleXmlFormat: () => void
	onStatsChange?: (stats: DocStats) => void
}

export function useEditorMount(deps: UseEditorMountDeps): OnMount {
	const { refs, modeRef, setEditorError, handleJsonAction, handleXmlFormat, onStatsChange } = deps

	return useCallback((editor, monaco) => {
		refs.editorRef.current = editor
		editor.setValue(refs.jsonTextRef.current)
		const initialModel = editor.getModel()
		refs.versionIdRef.current = initialModel ? initialModel.getVersionId() : 0
		if (initialModel && onStatsChange) {
			onStatsChange({
				bytes: initialModel.getValueLength(),
				lines: initialModel.getLineCount(),
			})
		}

		editor.onDidPaste(() => {
			refs.jsonTextRef.current = editor.getValue()
			const m = editor.getModel()
			if (m) {
				refs.versionIdRef.current = m.getVersionId()
				onStatsChange?.({ bytes: m.getValueLength(), lines: m.getLineCount() })
			}
		})

		let timer: ReturnType<typeof setTimeout> | null = null
		editor.onDidChangeModelContent(() => {
			setEditorError('')
			const model = editor.getModel()
			if (model && onStatsChange) {
				onStatsChange({ bytes: model.getValueLength(), lines: model.getLineCount() })
			}
			if (timer) clearTimeout(timer)
			timer = setTimeout(() => {
				const currentModel = editor.getModel()
				if (!currentModel || currentModel.getValueLength() > EDITOR_SYNC_MAX) return
				refs.jsonTextRef.current = editor.getValue()
				refs.versionIdRef.current = currentModel.getVersionId()
				timer = null
			}, EDITOR_SYNC_DEBOUNCE_MS)
		})
		editor.onDidDispose(() => {
			if (timer) { clearTimeout(timer); timer = null }
		})

		editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyI, () => {
			if (modeRef.current === 'json') handleJsonAction('format')
			else handleXmlFormat()
		})
		editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.KeyI, () => {
			if (modeRef.current === 'json') handleJsonAction('compact')
		})
	}, [refs, modeRef, setEditorError, handleJsonAction, handleXmlFormat, onStatsChange])
}
