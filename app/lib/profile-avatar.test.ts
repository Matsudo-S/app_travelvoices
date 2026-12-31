import { isUploadedAvatarUrl, resolveAvatarUrl } from './profile-avatar'

const uploaded =
  'https://example.supabase.co/storage/v1/object/public/avatars/user-1/abc.png'
const google = 'https://lh3.googleusercontent.com/a/xyz=s96-c'

describe('isUploadedAvatarUrl', () => {
  it('avatarsバケットの公開URLをアップロード済みと判定する', () => {
    expect(isUploadedAvatarUrl(uploaded)).toBe(true)
  })
  it('Googleの画像URLはアップロード済みではない', () => {
    expect(isUploadedAvatarUrl(google)).toBe(false)
  })
  it('null・空文字はfalse', () => {
    expect(isUploadedAvatarUrl(null)).toBe(false)
    expect(isUploadedAvatarUrl('')).toBe(false)
    expect(isUploadedAvatarUrl(undefined)).toBe(false)
  })
})

describe('resolveAvatarUrl', () => {
  it('ログイン同期でGoogle画像が来てもアップロード済み画像を保持する', () => {
    expect(resolveAvatarUrl(uploaded, google)).toBe(uploaded)
  })
  it('新しいアップロード画像への変更は反映する', () => {
    const next =
      'https://example.supabase.co/storage/v1/object/public/avatars/user-1/def.png'
    expect(resolveAvatarUrl(uploaded, next)).toBe(next)
  })
  it('初回ログイン時はGoogle画像を初期値にする', () => {
    expect(resolveAvatarUrl(null, google)).toBe(google)
  })
  it('アップロード済み画像はnullでも消えない', () => {
    expect(resolveAvatarUrl(uploaded, null)).toBe(uploaded)
  })
})
