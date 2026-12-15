import { useEffect, useRef } from 'react'
import { GoogleOAuthProvider, useGoogleOAuth } from '@react-oauth/google'

const containerHeightMap = { large: 40, medium: 32, small: 20 }

// Singleton state keeps GSI initialized once across StrictMode remounts and route changes.
let initializedClientId = null
const activeHandlers = {
  onSuccess: null,
  onError: null,
}

function extractClientId(credentialResponse) {
  return credentialResponse?.clientId ?? credentialResponse?.client_id ?? null
}

function dispatchCredentialResponse(credentialResponse) {
  if (!credentialResponse?.credential) {
    activeHandlers.onError?.()
    return
  }
  activeHandlers.onSuccess?.({
    credential: credentialResponse.credential,
    clientId: extractClientId(credentialResponse),
    select_by: credentialResponse.select_by,
  })
}

export function GoogleAuthProvider({ children }) {
  const clientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || import.meta.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID) || ''
  return <GoogleOAuthProvider clientId={clientId}>{children}</GoogleOAuthProvider>
}

export function GoogleSignInButton({
  onSuccess,
  onError,
  type = 'standard',
  theme = 'outline',
  size = 'large',
  text,
  shape,
  logo_alignment,
  width,
  locale,
  click_listener,
  containerProps,
}) {
  const btnContainerRef = useRef(null)
  const { clientId, scriptLoadedSuccessfully } = useGoogleOAuth()

  useEffect(() => {
    activeHandlers.onSuccess = onSuccess
    activeHandlers.onError = onError
  }, [onSuccess, onError])

  useEffect(() => {
    const gsi = window?.google?.accounts?.id
    if (!scriptLoadedSuccessfully || !clientId || !gsi || !btnContainerRef.current) return

    if (initializedClientId !== clientId) {
      gsi.initialize({
        client_id: clientId,
        callback: dispatchCredentialResponse,
      })
      initializedClientId = clientId
    }

    btnContainerRef.current.innerHTML = ''
    gsi.renderButton(btnContainerRef.current, {
      type,
      theme,
      size,
      text,
      shape,
      logo_alignment,
      width,
      locale,
      click_listener,
    })

    return () => {
      if (btnContainerRef.current) {
        btnContainerRef.current.innerHTML = ''
      }
    }
  }, [
    clientId,
    scriptLoadedSuccessfully,
    type,
    theme,
    size,
    text,
    shape,
    logo_alignment,
    width,
    locale,
    click_listener,
  ])

  return (
    <div
      {...containerProps}
      ref={btnContainerRef}
      style={{ height: containerHeightMap[size] || 40, ...containerProps?.style }}
    />
  )
}
