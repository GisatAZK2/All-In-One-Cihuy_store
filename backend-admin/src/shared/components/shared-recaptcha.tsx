'use client'

import { memo, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

const RECAPTCHA_SCRIPT_SRC = 'https://www.google.com/recaptcha/api.js?render=explicit'
const TOKEN_TTL_MS = 90 * 1000
const INVALIDATE_EVENT = 'cihuy:invalidate-captcha'

let recaptchaScriptPromise = null

function ensureRecaptchaScript() {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'))
  if (window.grecaptcha?.render) return Promise.resolve(window.grecaptcha)
  if (recaptchaScriptPromise) return recaptchaScriptPromise

  recaptchaScriptPromise = new Promise((resolve, reject) => {
    const waitReady = () => {
      let attempts = 0
      const timer = setInterval(() => {
        attempts += 1
        if (window.grecaptcha?.render) {
          clearInterval(timer)
          resolve(window.grecaptcha)
        } else if (attempts >= 50) {
          clearInterval(timer)
          recaptchaScriptPromise = null
          reject(new Error('grecaptcha load timeout'))
        }
      }, 150)
    }

    const existing = document.querySelector(`script[src="${RECAPTCHA_SCRIPT_SRC}"]`)
    if (existing) {
      waitReady()
      return
    }

    const script = document.createElement('script')
    script.src = RECAPTCHA_SCRIPT_SRC
    script.async = true
    script.defer = true
    script.onload = waitReady
    script.onerror = () => {
      recaptchaScriptPromise = null
      reject(new Error('Failed to load reCAPTCHA script'))
    }
    document.head.appendChild(script)
  })

  return recaptchaScriptPromise
}

export function clearStoredCaptchaTokens() {
  if (typeof window === 'undefined') return
  localStorage.removeItem('recaptchaToken')
  localStorage.removeItem('lastCaptchaTime')
  localStorage.removeItem('captchaToken')
  localStorage.removeItem('captchaTimestamp')
}

export function invalidateCaptcha() {
  clearStoredCaptchaTokens()
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(INVALIDATE_EVENT))
  }
}

function readValidStoredToken(tokenKey, timeKey) {
  if (typeof window === 'undefined') return null
  const savedToken = localStorage.getItem(tokenKey)
  const savedTime = parseInt(localStorage.getItem(timeKey) || '0', 10)
  if (savedToken && savedTime && Date.now() - savedTime < TOKEN_TTL_MS) {
    return savedToken
  }
  localStorage.removeItem(tokenKey)
  localStorage.removeItem(timeKey)
  return null
}

function isLocalDev() {
  if (typeof window === 'undefined') return false
  const host = window.location.hostname
  return process.env.NODE_ENV !== 'production' && (host === 'localhost' || host === '127.0.0.1')
}

function SharedReCaptcha({
  sitekey,
  onCaptchaChange,
  ariaLabel,
  theme = 'light',
  tokenStorageKey = 'recaptchaToken',
  timeStorageKey = 'lastCaptchaTime',
}: any) {
  const containerRef = useRef<any>(null)
  const widgetIdRef = useRef<any>(null)
  const onChangeRef = useRef(onCaptchaChange)
  onChangeRef.current = onCaptchaChange

  const localDevBypass = isLocalDev()
  const [token, setToken] = useState(() =>
    localDevBypass ? 'test-dev-bypass' : readValidStoredToken(tokenStorageKey, timeStorageKey)
  )
  const [showModal, setShowModal] = useState(() =>
    localDevBypass ? false : !readValidStoredToken(tokenStorageKey, timeStorageKey)
  )
  const [renderError, setRenderError] = useState('')

  useEffect(() => {
    if (token) {
      onChangeRef.current?.(token)
    }
  }, [token])

  useEffect(() => {
    if (localDevBypass) return undefined
    const handleInvalidate = () => {
      setToken(null)
      onChangeRef.current?.(null)
      setShowModal(true)
    }

    window.addEventListener(INVALIDATE_EVENT, handleInvalidate)
    const interval = setInterval(() => {
      const valid = readValidStoredToken(tokenStorageKey, timeStorageKey)
      if (!valid) {
        setToken(null)
        onChangeRef.current?.(null)
        setShowModal(true)
      }
    }, 15000)

    return () => {
      window.removeEventListener(INVALIDATE_EVENT, handleInvalidate)
      clearInterval(interval)
    }
  }, [tokenStorageKey, timeStorageKey])

  useEffect(() => {
    if (!showModal) return undefined
    if (!sitekey) {
      setRenderError('Konfigurasi NEXT_PUBLIC_RECAPTCHA_SITE_KEY belum tersedia.')
      return undefined
    }

    let cancelled = false
    setRenderError('')

    ensureRecaptchaScript()
      .then((grecaptcha) => {
        if (cancelled || !containerRef.current) return
        containerRef.current.innerHTML = ''
        widgetIdRef.current = grecaptcha.render(containerRef.current, {
          sitekey,
          theme: theme === 'dark' ? 'dark' : 'light',
          callback: (newToken) => {
            localStorage.setItem(tokenStorageKey, newToken)
            localStorage.setItem(timeStorageKey, Date.now().toString())
            setToken(newToken)
            setShowModal(false)
            onChangeRef.current?.(newToken)
          },
          'expired-callback': () => {
            clearStoredCaptchaTokens()
            setToken(null)
            setShowModal(true)
            onChangeRef.current?.(null)
            if (window.grecaptcha && widgetIdRef.current !== null) {
              try {
                window.grecaptcha.reset(widgetIdRef.current)
              } catch {
                // Ignore reset error on unmounted widget
              }
            }
          },
          'error-callback': () => {
            clearStoredCaptchaTokens()
            setToken(null)
            setRenderError('Gagal memverifikasi CAPTCHA. Muat ulang atau coba lagi.')
            onChangeRef.current?.(null)
          },
        })
      })
      .catch(() => {
        if (!cancelled) {
          setRenderError('Gagal memuat reCAPTCHA. Periksa koneksi internet Anda.')
          onChangeRef.current?.(null)
        }
      })

    return () => {
      cancelled = true
      if (widgetIdRef.current !== null && window.grecaptcha?.reset) {
        try {
          window.grecaptcha.reset(widgetIdRef.current)
        } catch {
          // Ignore reset error if DOM already torn down
        }
      }
      widgetIdRef.current = null
      if (containerRef.current) {
        containerRef.current.innerHTML = ''
      }
    }
  }, [showModal, sitekey, theme, tokenStorageKey, timeStorageKey])

  return (
    <AnimatePresence>
      {showModal && (
        <motion.div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <motion.div
            className="bg-white rounded-lg shadow-xl p-6 max-w-sm w-full"
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.92, opacity: 0 }}
            transition={{ duration: 0.2 }}
            aria-label={ariaLabel || 'Verifikasi Keamanan CAPTCHA'}
          >
            <h3 className="text-lg font-semibold text-gray-800 mb-3 text-center">
              Verifikasi Keamanan
            </h3>
            <p className="text-sm text-gray-600 mb-4 text-center">
              Silakan selesaikan CAPTCHA untuk melanjutkan. Ini diperlukan untuk keamanan.
            </p>
            <div ref={containerRef} className="flex justify-center min-h-[78px]" />
            {renderError ? (
              <p className="text-red-500 text-xs mt-3 text-center">{renderError}</p>
            ) : (
              !token && (
                <p className="text-red-500 text-xs mt-2 text-center">
                  Harap selesaikan CAPTCHA untuk melanjutkan.
                </p>
              )
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default memo(SharedReCaptcha)
