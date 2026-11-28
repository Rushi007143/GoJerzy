import type { ErrorRequestHandler, RequestHandler } from 'express'
import { ZodError } from 'zod'
import { HttpError } from '../lib/errors.js'
import { fieldErrors } from '../lib/schemas.js'

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ error: 'Not found.' })
}

export const errorHandler =
  (logger: Pick<Console, 'error'> = console): ErrorRequestHandler =>
  (err, _req, res, _next) => {
    if (err instanceof ZodError) {
      const fields = fieldErrors(err)
      res.status(400).json({ error: 'Please check the highlighted fields.', fieldErrors: fields })
      return
    }
    if (err instanceof HttpError) {
      res.status(err.status).json({ error: err.message, ...(err.fieldErrors ? { fieldErrors: err.fieldErrors } : {}), ...(err.extra ?? {}) })
      return
    }
    // Malformed JSON body from express.json()
    if (err?.type === 'entity.parse.failed') {
      res.status(400).json({ error: 'Request body must be valid JSON.' })
      return
    }
    if (err?.type === 'entity.too.large') {
      res.status(413).json({ error: 'Request is too large.' })
      return
    }
    logger.error(err)
    res.status(500).json({ error: 'Something went wrong on our side. Please try again.' })
  }
