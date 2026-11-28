/**
 * Owner-uploaded photos (destinations, experiences, the SUV).
 *
 * Files are checked by their actual bytes (JPEG, PNG or WebP only), given a
 * random name and written to UPLOAD_DIR, which the API serves at /api/uploads.
 * On hosts with ephemeral disks, mount a persistent volume at UPLOAD_DIR or
 * paste image URLs from your own storage instead.
 */
import { randomBytes } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { Request } from 'express'
import type { Config } from '../config/env.js'
import { HttpError } from '../lib/errors.js'

export const UPLOAD_ROUTE = '/api/uploads'

export function sniffImage(buf: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg'
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png'
  if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp'
  return null
}

export async function saveUpload(config: Config, req: Request): Promise<string> {
  const body = req.body
  if (!Buffer.isBuffer(body) || body.length === 0) throw new HttpError(400, 'Send a JPEG, PNG or WebP image (up to 5 MB) as the request body.')
  const ext = sniffImage(body)
  if (!ext) throw new HttpError(415, 'Only JPEG, PNG or WebP images can be uploaded.')
  await mkdir(config.uploadDir, { recursive: true })
  const name = `${Date.now().toString(36)}-${randomBytes(8).toString('hex')}.${ext}`
  await writeFile(path.join(config.uploadDir, name), body, { flag: 'wx' })
  const base = config.publicApiUrl ?? `${req.protocol}://${req.get('host')}`
  return `${base}${UPLOAD_ROUTE}/${name}`
}
