import { ActionButton } from './ActionButton'

interface DownloadModalProps {
	open: boolean
	name: string
	onNameChange: (name: string) => void
	onCancel: () => void
	onConfirm: () => void
}

export function DownloadModal({ open, name, onNameChange, onCancel, onConfirm }: DownloadModalProps) {
	if (!open) return null
	return (
		<div
			className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
			onClick={onCancel}
			onKeyDown={e => { if (e.key === 'Escape') onCancel() }}
		>
			<div
				role="dialog"
				aria-modal="true"
				className="w-full max-w-[22rem] rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5 shadow-[0_20px_48px_-12px_rgba(0,0,0,0.3)] animate-modal-in"
				onClick={e => e.stopPropagation()}
			>
				<h3 className="text-base font-semibold text-[var(--text-primary)]">Download file</h3>
				<p className="mt-1 text-xs text-[var(--text-secondary)]">Save as</p>
				<input
					type="text"
					className="mt-3 block h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3.5 font-mono text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] transition-colors focus:border-[var(--app-accent)] focus:bg-[var(--surface-card)] focus:outline-none focus:ring-2 focus:ring-[var(--app-accent)]/20"
					value={name}
					onChange={e => onNameChange(e.target.value)}
					onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); onConfirm() } }}
					autoFocus
				/>
				<div className="mt-5 flex justify-end gap-2">
					<button
						type="button"
						className="optical-center h-9 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 text-[13px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)]"
						onClick={onCancel}
					>
						Cancel
					</button>
					<ActionButton
						label="Download"
						disabled={!name.trim()}
						onClick={onConfirm}
					/>
				</div>
			</div>
		</div>
	)
}
