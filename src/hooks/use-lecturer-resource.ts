import { useLecturerAuth } from '../contexts/lecturer-auth-context'
import { ApiError } from '../services/api'
import { useApiResource } from './use-api-resource'

export function useLecturerResource<T>(
  loader: (token: string, signal: AbortSignal) => Promise<T>,
  deps: unknown[],
) {
  const { session, handleAuthFailure } = useLecturerAuth()

  return useApiResource(async (signal) => {
    if (!session) {
      throw new ApiError('LECTURER_TOKEN_INVALID', 'Silakan login kembali.', 401)
    }
    try {
      return await loader(session.token, signal)
    } catch (error) {
      handleAuthFailure(error)
      throw error
    }
  }, [session?.token, ...deps])
}
