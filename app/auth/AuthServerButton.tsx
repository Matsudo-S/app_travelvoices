import { createClient } from '@/lib/supabase/server'
import AuthClientButton from './AuthClientButton'

const AuthServerButton = async () => {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  return <AuthClientButton initialUserId={user?.id ?? null} />
}

export default AuthServerButton
