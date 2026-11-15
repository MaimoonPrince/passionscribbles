import { parseRecording } from './recording'

// docs/05 section 4.1: the simplified file stays under 40 KB.
export const MAX_RECORDING_BYTES = 40 * 1024

export function validateRecordingField(value: unknown): true | string {
  if (value === null || value === undefined) return true
  if (!parseRecording(value).ok) return 'This is not a handwriting recording.'
  const bytes = new TextEncoder().encode(JSON.stringify(value)).length
  return bytes <= MAX_RECORDING_BYTES ? true : `The recording is too large (${Math.ceil(bytes / 1024)} KB; 40 KB at most).`
}
