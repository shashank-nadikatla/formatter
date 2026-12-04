/** Shared icon-button class used across toolbar / panel buttons. */
export const iconBtn = [
	'optical-center w-8 h-8 rounded-lg shrink-0',
	'text-[var(--text-secondary)] transition-colors duration-150',
	'hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]',
	'focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--app-accent)]/30',
	'disabled:opacity-40 disabled:pointer-events-none',
].join(' ')

/** Shared Monaco options for read-only result panels (YAML / parsed JSON). */
export const readOnlyEditorOptions = {
	readOnly:                true,
	minimap:                 { enabled: false },
	scrollBeyondLastLine:    false,
	wordWrap:                'off' as const,
	fontFamily:              '"JetBrains Mono", ui-monospace, monospace',
	fontSize:                13,
	lineHeight:              20,
	lineNumbers:             'on' as const,
	folding:                 true,
	glyphMargin:             false,
	smoothScrolling:         true,
	renderWhitespace:        'none' as const,
	bracketPairColorization: { enabled: false },
	occurrencesHighlight:    'off' as const,
	padding:                 { top: 16, bottom: 16 },
	scrollbar:               { alwaysConsumeMouseWheel: false, horizontal: 'auto' as const, vertical: 'auto' as const, verticalScrollbarSize: 8, horizontalScrollbarSize: 8 },
	domReadOnly:             true,
}
