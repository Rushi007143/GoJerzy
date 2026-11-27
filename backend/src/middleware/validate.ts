import type { RequestHandler } from 'express'
import type { z } from 'zod'

/** Parses and replaces req.body; invalid input becomes a 400 with field errors. */
export const validateBody =
  <T extends z.ZodType>(schema: T): RequestHandler =>
  (req, _res, next) => {
    req.body = schema.parse(req.body ?? {})
    next()
  }

export const parseQuery = <T extends z.ZodType>(schema: T, query: unknown): z.infer<T> => schema.parse(query)
