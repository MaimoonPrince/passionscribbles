import type { MayShow } from '@/collections/ConsentRecords'

// The publish rule for testimonials (docs/02 section 14; plan R7 step 4): no consent record, no
// testimonial, and nothing shown beyond what was agreed. Used when staff save a testimonial and again
// when the website reads one, so a consent withdrawn later takes it off the site.

export type ConsentLike = { mayShow: MayShow; where: 'website' | 'social' | 'both'; withdrawnOn?: string | null } | null
type TestimonialLike = { published?: boolean | null; firstName?: string | null; showsFace?: boolean | null }

export type PublishProblem = 'no_consent' | 'withdrawn' | 'not_website' | 'name_not_allowed' | 'face_not_allowed'

export const PUBLISH_PROBLEMS: Record<PublishProblem, string> = {
  no_consent: 'Link a consent record before publishing. Only the owner can do this.',
  withdrawn: 'This consent was withdrawn, so the testimonial cannot be published.',
  not_website: 'This consent does not cover the website.',
  name_not_allowed: 'This consent covers the work only. Leave the first name empty.',
  face_not_allowed: 'This consent does not cover a photo with a face.',
}

export function publishProblem(t: TestimonialLike, consent: ConsentLike): PublishProblem | null {
  if (!t.published) return null
  if (!consent) return 'no_consent'
  if (consent.withdrawnOn) return 'withdrawn'
  if (consent.where === 'social') return 'not_website'
  if (t.firstName?.trim() && consent.mayShow === 'work') return 'name_not_allowed'
  if (t.showsFace && consent.mayShow !== 'face') return 'face_not_allowed'
  return null
}

// A consent record as read with its fields; an id alone, or nothing, counts as no consent.
export const consentOf = (c: unknown): ConsentLike => (c && typeof c === 'object' && 'mayShow' in c ? (c as NonNullable<ConsentLike>) : null)

// A student's picture in a hero column. No name or face is ever shown there, so any website consent
// that covers the work will do.
export const columnPictureProblem = (item: { consent?: unknown }): PublishProblem | null =>
  publishProblem({ published: true, firstName: null, showsFace: false }, consentOf(item.consent))
