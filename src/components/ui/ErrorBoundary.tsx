import React from 'react'
import { XCircle } from 'lucide-react'

interface ErrorBoundaryProps {
	children: React.ReactNode
	label?: string
	onError?: (error: Error, info: React.ErrorInfo) => void
}

interface ErrorBoundaryState {
	error: Error | null
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
	state: ErrorBoundaryState = { error: null }

	static getDerivedStateFromError(error: Error): ErrorBoundaryState {
		return { error }
	}

	componentDidCatch(error: Error, info: React.ErrorInfo) {
		this.props.onError?.(error, info)
		// eslint-disable-next-line no-console
		console.error('[ErrorBoundary]', this.props.label ?? 'panel', error, info.componentStack)
	}

	private handleReset = () => this.setState({ error: null })

	render() {
		const { error } = this.state
		if (!error) return this.props.children

		const { label } = this.props
		return (
			<div className="overflow-hidden rounded-2xl border border-red-500/25 bg-red-500/10 shadow-[var(--card-shadow)]">
				<div className="flex items-start gap-3 px-4 py-5">
					<XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
					<div className="min-w-0 flex-1">
						<p className="text-sm font-semibold text-red-600 dark:text-red-300">
							{label ? `Unable to display ${label}` : 'Unable to display this section'}
						</p>
						<p className="mt-1 text-xs text-red-500 dark:text-red-400">
							You can dismiss this notice and try again.
						</p>
						<pre className="mt-3 max-h-40 overflow-auto rounded-xl border border-red-500/20 bg-[var(--surface-card)] p-3 font-mono text-[11px] text-red-600 dark:text-red-300">
							{error.message}
						</pre>
						<button
							type="button"
							className="optical-center mt-3 h-8 rounded-full border border-red-500/25 bg-[var(--surface-card)] px-3.5 text-xs font-medium text-red-600 dark:text-red-300 transition-colors hover:bg-red-500/15"
							onClick={this.handleReset}
						>
							Dismiss
						</button>
					</div>
				</div>
			</div>
		)
	}
}
