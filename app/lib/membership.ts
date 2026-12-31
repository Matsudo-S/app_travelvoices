import { PREMIUM_MEMBERSHIP_PRICE } from './price'

// Stripe metadataで作者サブスクと区別するための種別
export const PLATFORM_MEMBERSHIP_KIND = 'platform_membership'

export function isPlatformMembershipMetadata(
  metadata: Record<string, string> | null | undefined,
): boolean {
  return metadata?.kind === PLATFORM_MEMBERSHIP_KIND && !!metadata?.user_id
}

export interface PlatformMembership {
  id: string
  price: number
  status: string
  currentPeriodEnd: string | null
  cancelAtPeriodEnd: boolean
}

export function isMembershipActive(
  membership: Pick<PlatformMembership, 'status' | 'currentPeriodEnd'> | null | undefined,
  now: Date = new Date(),
): boolean {
  if (!membership) return false
  if (membership.status !== 'active' && membership.status !== 'trialing') return false
  return !membership.currentPeriodEnd || new Date(membership.currentPeriodEnd) > now
}

export { PREMIUM_MEMBERSHIP_PRICE }
