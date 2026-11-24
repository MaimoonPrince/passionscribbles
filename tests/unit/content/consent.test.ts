import { describe, expect, it } from 'vitest'

import { publishProblem, type ConsentLike } from '@/lib/content/consent'

// "No consent record, no testimonial", and what is shown follows what was agreed (docs/02 section 14;
// docs/05 R7 "Done when"; plan R7 step 4).
const consent = (over: Partial<NonNullable<ConsentLike>> = {}): ConsentLike => ({ mayShow: 'work', where: 'website', withdrawnOn: null, ...over })
const work = { published: true, firstName: '', showsFace: false }

describe('publishProblem', () => {
  it('a draft needs nothing', () => {
    expect(publishProblem({ published: false }, null)).toBeNull()
  })

  it('refuses to publish without a consent record', () => {
    expect(publishProblem(work, null)).toBe('no_consent')
  })

  it('refuses a consent that was withdrawn', () => {
    expect(publishProblem(work, consent({ withdrawnOn: '2026-11-20T00:00:00.000Z' }))).toBe('withdrawn')
  })

  it('refuses a consent for social media only', () => {
    expect(publishProblem(work, consent({ where: 'social' }))).toBe('not_website')
    expect(publishProblem(work, consent({ where: 'both' }))).toBeNull()
  })

  it('work only: no first name may be shown', () => {
    expect(publishProblem({ ...work, firstName: 'Aadhya' }, consent({ mayShow: 'work' }))).toBe('name_not_allowed')
    expect(publishProblem({ ...work, firstName: '  ' }, consent({ mayShow: 'work' }))).toBeNull()
    expect(publishProblem({ ...work, firstName: 'Aadhya' }, consent({ mayShow: 'work-first-name' }))).toBeNull()
  })

  it('a photo with a face needs consent for a face', () => {
    expect(publishProblem({ ...work, showsFace: true }, consent({ mayShow: 'work-first-name' }))).toBe('face_not_allowed')
    expect(publishProblem({ ...work, firstName: 'Aadhya', showsFace: true }, consent({ mayShow: 'face' }))).toBeNull()
  })

  it('the work alone, with consent for the website, may be published', () => {
    expect(publishProblem(work, consent())).toBeNull()
  })
})
