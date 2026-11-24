import { policyMetadata, policyPage } from '@/components/content/policy-page'

export const dynamic = 'force-dynamic'

// docs/05 6.3: written in admin → Pages.
export const generateMetadata = policyMetadata('shipping')
export default policyPage('shipping')
