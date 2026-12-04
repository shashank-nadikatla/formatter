import { useEffect, useRef, useCallback } from 'react'
import { WorkerResponse } from '../workers/jsonWorker'

type PendingCallback = (res: WorkerResponse) => void

export function useJsonWorker() {
	const workerRef = useRef<Worker | null>(null)
	const pendingRef = useRef<Map<number, PendingCallback>>(new Map())
	const idRef = useRef(0)

	useEffect(() => {
		const worker = new Worker(new URL('../workers/jsonWorker.ts', import.meta.url), { type: 'module' })
		workerRef.current = worker
		worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
			const cb = pendingRef.current.get(e.data.id)
			if (cb) { pendingRef.current.delete(e.data.id); cb(e.data) }
		}
		return () => worker.terminate()
	}, [])

	const send = useCallback((req: Record<string, unknown>): Promise<WorkerResponse> => {
		return new Promise((resolve) => {
			const id = ++idRef.current
			pendingRef.current.set(id, resolve)
			workerRef.current?.postMessage({ ...req, id })
		})
	}, [])

	return send
}
