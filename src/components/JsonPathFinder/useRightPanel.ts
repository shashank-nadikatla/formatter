import { useCallback, useState } from 'react'
import { useJsonWorker } from '../../hooks/useJsonWorker'
import { useTransientFlag } from '../../hooks/useTransientFlag'
import { ToastData } from '../ui/Toast'
import { RightPanel } from '../Editor/EditorToolbar'
import { EditorRefs } from './useEditorRefs'
import { parseStringified } from './parseStringified'

export interface UseRightPanelDeps {
	send: ReturnType<typeof useJsonWorker>
	showToast: (type: ToastData['type'], message: string, duration?: number) => void
	refs: EditorRefs
	setLoading: (b: boolean) => void
	openDownloadModal: (source: 'editor' | 'yaml' | 'json') => void
}

/**
 * Owns everything that lives in the right-hand panel: which panel is shown,
 * the YAML / parsed-JSON / XML-to-JSON outputs, their copy flags, the
 * conversion handlers, and the per-panel clear/download bindings.
 */
export function useRightPanel(deps: UseRightPanelDeps) {
	const { send, showToast, refs, setLoading, openDownloadModal } = deps

	const [rightPanel,  setRightPanel]  = useState<RightPanel>('paths')
	const [yamlOutput,  setYamlOutput]  = useState('')
	const [jsonOutput,  setJsonOutput]  = useState('')
	const [showXmlJson, setShowXmlJson] = useState(false)

	const [yamlCopied, flashYamlCopied] = useTransientFlag()
	const [jsonCopied, flashJsonCopied] = useTransientFlag()

	const handleToYaml = useCallback(async () => {
		const text = refs.syncTextRef()
		setLoading(true)
		try {
			const res = await send({ type: 'toYaml', text })
			if (!res.ok) { showToast('error', res.error); return }
			if ('result' in res) {
				setYamlOutput(res.result)
				setRightPanel('yaml')
				showToast('success', 'Converted to YAML')
			}
		} finally { setLoading(false) }
	}, [refs, send, showToast, setLoading])

	const handleXmlToJson = useCallback(async () => {
		const text = refs.syncTextRef()
		setLoading(true)
		try {
			const res = await send({ type: 'xmlToJson', text })
			if (!res.ok) { showToast('error', res.error); return }
			if ('result' in res) {
				setJsonOutput(res.result)
				setShowXmlJson(true)
				showToast('success', 'Converted to JSON')
			}
		} finally { setLoading(false) }
	}, [refs, send, showToast, setLoading])

	const handleParseStringified = useCallback(() => {
		const result = parseStringified(refs.syncTextRef())
		if (!result.ok) { showToast('error', result.error); return }
		setJsonOutput(result.result)
		setRightPanel('parsed')
		showToast('success', 'Converted to JSON')
	}, [refs, showToast])

	const handleCopyYaml = useCallback(() => {
		if (!yamlOutput) return
		navigator.clipboard.writeText(yamlOutput)
		flashYamlCopied()
		showToast('success', 'YAML copied to clipboard')
	}, [yamlOutput, showToast, flashYamlCopied])

	const handleCopyJson = useCallback(() => {
		if (!jsonOutput) return
		navigator.clipboard.writeText(jsonOutput)
		flashJsonCopied()
		showToast('success', 'JSON copied to clipboard')
	}, [jsonOutput, showToast, flashJsonCopied])

	const handleDownloadYaml = useCallback(() => openDownloadModal('yaml'), [openDownloadModal])
	const handleDownloadJson = useCallback(() => openDownloadModal('json'), [openDownloadModal])

	const clearYaml       = useCallback(() => { setYamlOutput(''); setRightPanel('paths') }, [])
	const clearParsedJson = useCallback(() => { setJsonOutput(''); setRightPanel('paths') }, [])
	const clearXmlJson    = useCallback(() => { setJsonOutput(''); setShowXmlJson(false) }, [])

	const resetForModeSwitch = useCallback(() => {
		setRightPanel('paths')
		setShowXmlJson(false)
	}, [])

	return {
		rightPanel, setRightPanel,
		yamlOutput, jsonOutput,
		yamlCopied, jsonCopied,
		showXmlJson,
		handleToYaml, handleXmlToJson, handleParseStringified,
		handleCopyYaml, handleCopyJson,
		handleDownloadYaml, handleDownloadJson,
		clearYaml, clearParsedJson, clearXmlJson,
		resetForModeSwitch,
	}
}
