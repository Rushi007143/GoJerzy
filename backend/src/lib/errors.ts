export class HttpError extends Error {
  status: number
  fieldErrors?: Record<string, string>
  /** Extra JSON merged into the error response (e.g. schedule conflicts). */
  extra?: Record<string, unknown>
  constructor(status: number, message: string, fieldErrors?: Record<string, string>, extra?: Record<string, unknown>) {
    super(message)
    this.status = status
    this.fieldErrors = fieldErrors
    this.extra = extra
  }
}

export const notFound = (what = 'Resource') => new HttpError(404, `${what} not found.`)
