import React, { useCallback, useState } from 'react'
import { ToastData } from '../ui/Toast'
import { Mode } from '../Editor/EditorToolbar'

export type DownloadSource = 'editor' | 'yaml' | 'json'

export interface UseDownloadDeps {
	syncTextRef: () => string
	modeRef: React.MutableRefObject<Mode>
	yamlOutput: string
	jsonOutput: string
	showToast: (type: ToastData['type'], message: string, duration?: number) => void
}

export function useDownload(deps: UseDownloadDeps) {
	const { syncTextRef, modeRef, yamlOutput, jsonOutput, showToast } = deps

	const [showDownload, setShowDownload] = useState(false)
	const [downloadName, setDownloadName] = useState('')
	const [downloadSource, setDownloadSource] = useState<DownloadSource>('editor')

	const openDownloadModal = useCallback((source: DownloadSource = 'editor') => {
		if (source === 'yaml') {
			if (!yamlOutput.trim()) { showToast('error', 'Nothing to download'); return }
			setDownloadName('data.yaml')
		} else if (source === 'json') {
			if (!jsonOutput.trim()) { showToast('error', 'Nothing to download'); return }
			setDownloadName('data.json')
		} else {
			const text = syncTextRef()
			if (!text.trim()) { showToast('error', 'Nothing to download'); return }
			setDownloadName(`data.${modeRef.current === 'json' ? 'json' : 'xml'}`)
		}
		setDownloadSource(source)
		setShowDownload(true)
	}, [syncTextRef, modeRef, yamlOutput, jsonOutput, showToast])

	const confirmDownload = useCallback(() => {
		const name = downloadName.trim()
		if (!name) return

		const text = downloadSource === 'yaml' ? yamlOutput
			: downloadSource === 'json' ? jsonOutput
			: syncTextRef()
		const mime = downloadSource === 'yaml' ? 'text/yaml'
			: downloadSource === 'json' ? 'application/json'
			: (modeRef.current === 'json' ? 'application/json' : 'text/xml')

		const blob = new Blob([text], { type: mime })
		const url = URL.createObjectURL(blob)
		const a = document.createElement('a')
		a.href = url
		a.download = name
		a.click()
		setTimeout(() => URL.revokeObjectURL(url), 0)
		setShowDownload(false)
		showToast('success', `Downloading ${name}`)
	}, [downloadName, downloadSource, syncTextRef, modeRef, yamlOutput, jsonOutput, showToast])

	const cancelDownload = useCallback(() => setShowDownload(false), [])

	return {
		showDownload,
		downloadName,
		setDownloadName,
		openDownloadModal,
		confirmDownload,
		cancelDownload,
	}
}
