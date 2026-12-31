'use client'

import { useEffect } from 'react'

export default function AuthProvider() {
  useEffect(() => {
    console.log('AuthProvider mounted')
    return () => {
      console.log('AuthProvider unmounted')
    }
  }, [])

  return null // このコンポーネントは何もレンダリングしない
}
