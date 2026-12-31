// ユーザーがアップロードしたプロフィール画像（Supabase Storage の avatars バケット）かどうか。
// ログイン時の同期処理（DBトリガー等）が Google のプロフィール画像で
// profiles.avatar_url を上書きしても、アップロード済み画像を保持するための判定。
// DB側のガードトリガー（supabase/migrations/20270101010000_avatar_persist.sql）も
// 同じ条件で上書きを防ぐ。
export function isUploadedAvatarUrl(url: string | null | undefined): boolean {
  if (!url) return false
  return url.includes('/storage/v1/object/public/avatars/')
}

// 既存がアップロード済み画像で、新しい値がそれ以外（Google画像など）なら既存を保持する。
export function resolveAvatarUrl(
  current: string | null | undefined,
  next: string | null | undefined
): string | null {
  if (isUploadedAvatarUrl(current) && !isUploadedAvatarUrl(next)) {
    return current ?? null
  }
  return next ?? null
}
