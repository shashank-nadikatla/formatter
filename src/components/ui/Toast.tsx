import { CheckCircle2, XCircle } from 'lucide-react'

export type ToastKind = 'success' | 'error'
export type ToastData = { type: ToastKind; message: string }

export function Toast({ toast }: { toast: ToastData | null }) {
	if (!toast) return null
	return (
		<div className="fixed top-5 right-5 z-50 animate-fade-in">
			<div
				role={toast.type === 'error' ? 'alert' : 'status'}
				className={`optical-center gap-2 rounded-full border px-4 py-2 text-[13px] font-medium shadow-[0_8px_24px_rgba(0,0,0,0.16)] backdrop-blur-md ${
					toast.type === 'success'
						? 'border-[var(--border-hairline)] bg-[var(--surface-card)]/95 text-[var(--text-primary)]'
						: 'border-red-500/25 bg-red-500/15 text-red-600 dark:text-red-300'
				}`}
			>
				{toast.type === 'success'
					? <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--app-accent)]" />
					: <XCircle className="h-4 w-4 shrink-0 text-red-500" />}
				<span>{toast.message}</span>
			</div>
		</div>
	)
}
