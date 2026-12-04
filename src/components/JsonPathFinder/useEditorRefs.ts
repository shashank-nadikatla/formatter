import { useCallback, useRef } from 'react'
import { EDITOR_FAST_PATH_LIMIT } from '../../constants'

type MonacoEditor = import('monaco-editor').editor.IStandaloneCodeEditor

export type EditorRefs = ReturnType<typeof useEditorRefs>

export function useEditorRefs(initialText = '{}') {
	const editorRef    = useRef<MonacoEditor | null>(null)
	const jsonTextRef  = useRef<string>(initialText)
	const versionIdRef = useRef<number>(0)

	const syncTextRef = useCallback((): string => {
		const model = editorRef.current?.getModel()
		if (!model) return jsonTextRef.current
		const currentVersion = model.getVersionId()
		if (currentVersion !== versionIdRef.current) {
			jsonTextRef.current = model.getValue()
			versionIdRef.current = currentVersion
		}
		return jsonTextRef.current
	}, [])

	const updateEditorContent = useCallback((text: string) => {
		const editor = editorRef.current
		const model  = editor?.getModel()
		if (!editor || !model) return
		if (text.length > EDITOR_FAST_PATH_LIMIT) {
			model.setValue(text)
		} else {
			editor.pushUndoStop()
			model.pushEditOperations([], [{ range: model.getFullModelRange(), text }], () => null)
			editor.pushUndoStop()
		}
		jsonTextRef.current = text
		versionIdRef.current = model.getVersionId()
		editor.setPosition({ lineNumber: 1, column: 1 })
		editor.setScrollPosition({ scrollTop: 0, scrollLeft: 0 })
	}, [])

	return { editorRef, jsonTextRef, versionIdRef, syncTextRef, updateEditorContent }
}
