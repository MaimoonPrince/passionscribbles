import { createHash, randomBytes } from 'node:crypto'

// The private order link is /[lang]/order/<token>. Only the SHA-256 of the token is stored, so a copy
// of the database can't be turned into working order links.
export const newToken = (): string => randomBytes(32).toString('base64url')

export const hashToken = (token: string): string => createHash('sha256').update(token).digest('hex')
