import { isPlatformMembershipMetadata, isMembershipActive, PREMIUM_MEMBERSHIP_PRICE } from './membership'

describe('platform membership', () => {
  it('有料会員は月額5000円で個人サブスク上限3000円より上', () => {
    expect(PREMIUM_MEMBERSHIP_PRICE).toBe(5000)
    expect(PREMIUM_MEMBERSHIP_PRICE).toBeGreaterThan(3000)
  })
  it('metadataで作者サブスクと区別できる', () => {
    expect(isPlatformMembershipMetadata({ kind: 'platform_membership', user_id: 'u1' })).toBe(true)
    expect(isPlatformMembershipMetadata({ subscriber_id: 'u1', author_id: 'u2' })).toBe(false)
    expect(isPlatformMembershipMetadata(null)).toBe(false)
  })
  it('加入中判定', () => {
    const now = new Date('2027-01-01T00:00:00Z')
    expect(isMembershipActive({ status: 'active', currentPeriodEnd: '2027-02-01T00:00:00Z' }, now)).toBe(true)
    expect(isMembershipActive({ status: 'active', currentPeriodEnd: '2026-12-01T00:00:00Z' }, now)).toBe(false)
    expect(isMembershipActive({ status: 'canceled', currentPeriodEnd: '2027-02-01T00:00:00Z' }, now)).toBe(false)
    expect(isMembershipActive(null, now)).toBe(false)
  })
})
