import { useCallback, useEffect, useState } from 'react'
import { asApiError, isAbortError, type ApiError } from '../services/api'

interface ResourceState<T> {
  data: T | null
  error: ApiError | null
  loading: boolean
}

export function useApiResource<T>(
  loader: (signal: AbortSignal) => Promise<T>,
  deps: unknown[],
): ResourceState<T> & { reload: () => void } {
  const [state, setState] = useState<ResourceState<T>>({
    data: null,
    error: null,
    loading: true,
  })
  const [nonce, setNonce] = useState(0)

  const reload = useCallback(() => setNonce((value) => value + 1), [])

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    setState((previous) => ({ data: previous.data, error: null, loading: true }))
    loader(controller.signal)
      .then((data) => {
        if (active) setState({ data, error: null, loading: false })
      })
      .catch((error: unknown) => {
        if (!active || isAbortError(error)) return
        setState({ data: null, error: asApiError(error), loading: false })
      })
    return () => {
      active = false
      controller.abort()
    }
    // loader sengaja tidak menjadi dependency; pemanggil memberi deps data.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, nonce])

  return { ...state, reload }
}
