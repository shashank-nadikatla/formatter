import type { BeforeMount } from '@monaco-editor/react'

export const defineEditorThemes: BeforeMount = (monaco) => {
	monaco.editor.defineTheme('jpf-light', {
		base: 'vs',
		inherit: true,
		rules: [],
		colors: {
			'editor.background': '#ffffff',
			'editorGutter.background': '#ffffff',
			'editorLineNumber.foreground': '#86868b',
			'editorLineNumber.activeForeground': '#1d1d1f',
		},
	})

	monaco.editor.defineTheme('jpf-dark', {
		base: 'vs-dark',
		inherit: true,
		rules: [],
		colors: {
			'editor.background': '#16161a',
			'editorGutter.background': '#16161a',
			'editorLineNumber.foreground': '#8e8e93',
			'editorLineNumber.activeForeground': '#f5f5f7',
		},
	})
}

export const EDITOR_OPTIONS = {
	minimap:                 { enabled: false },
	scrollBeyondLastLine:    false,
	wordWrap:                'off' as const,
	fontFamily:              '"JetBrains Mono", ui-monospace, monospace',
	fontSize:                13,
	lineHeight:              20,
	lineNumbers:             'on' as const,
	folding:                 true,
	foldingStrategy:         'auto' as const,
	showFoldingControls:     'always' as const,
	glyphMargin:             false,
	smoothScrolling:         true,
	renderWhitespace:        'none' as const,
	largeFileOptimizations:  true,
	bracketPairColorization: { enabled: false },
	occurrencesHighlight:    'off' as const,
	padding:                 { top: 20, bottom: 20 },
	scrollbar: {
		alwaysConsumeMouseWheel: false,
		horizontal:              'auto' as const,
		vertical:                'auto' as const,
		verticalScrollbarSize:   8,
		horizontalScrollbarSize: 8,
	},
}
