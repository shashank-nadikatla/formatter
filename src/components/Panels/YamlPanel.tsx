import { ReadOnlyEditorPanel } from './ReadOnlyEditorPanel'

interface YamlPanelProps {
	yamlOutput: string
	yamlCopied: boolean
	onCopy: () => void
	onDownload: () => void
	onClear: () => void
	theme?: 'light' | 'dark'
}

export function YamlPanel({ yamlOutput, yamlCopied, onCopy, onDownload, onClear, theme = 'light' }: YamlPanelProps) {
	return (
		<ReadOnlyEditorPanel
			title="JSON to YAML"
			language="yaml"
			value={yamlOutput}
			placeholder="# Click the YAML button to convert JSON"
			copied={yamlCopied}
			onCopy={onCopy}
			onDownload={onDownload}
			onClear={onClear}
			copyTitle="Copy YAML"
			downloadTitle="Download YAML"
			theme={theme}
		/>
	)
}
