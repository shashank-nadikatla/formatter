import { ReadOnlyEditorPanel } from './ReadOnlyEditorPanel'

interface JsonOutputPanelProps {
	jsonOutput: string
	jsonCopied: boolean
	onCopy: () => void
	onDownload: () => void
	onClear: () => void
	title?: string
	theme?: 'light' | 'dark'
}

export function JsonOutputPanel({
	jsonOutput, jsonCopied, onCopy, onDownload, onClear, title = 'XML to JSON', theme = 'light',
}: JsonOutputPanelProps) {
	return (
		<ReadOnlyEditorPanel
			title={title}
			language="json"
			value={jsonOutput}
			placeholder="// Click the JSON button to convert XML"
			copied={jsonCopied}
			onCopy={onCopy}
			onDownload={onDownload}
			onClear={onClear}
			copyTitle="Copy JSON"
			downloadTitle="Download JSON"
			theme={theme}
		/>
	)
}
