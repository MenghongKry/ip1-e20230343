// Thin wrapper around fetch. Every service goes through here, so swapping the
// mock API (json-server) for the NestJS API later only changes VITE_API_URL.

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001'
const MOCK_DELAY = Number(import.meta.env.VITE_MOCK_DELAY ?? 0)

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE'

async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  if (MOCK_DELAY > 0) await sleep(MOCK_DELAY)

  let response: Response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    // fetch only rejects on network failure (server down, CORS, offline).
    throw new ApiError('Cannot reach the server. Is the mock API running (npm run mock)?', 0)
  }

  if (!response.ok) {
    const message = response.status === 404 ? 'Not found' : `Request failed (${response.status})`
    throw new ApiError(message, response.status)
  }
  return (await response.json()) as T
}

export const http = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body: unknown) => request<T>('POST', path, body),
  patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, body),
  del: <T>(path: string) => request<T>('DELETE', path),
}

/** Turns any thrown value into a message a user can read. */
export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  return 'Something went wrong'
}
