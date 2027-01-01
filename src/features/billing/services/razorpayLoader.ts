const RAZORPAY_SCRIPT_SRC = 'https://checkout.razorpay.com/v1/checkout.js'
const SCRIPT_TIMEOUT_MS = 15000

let loaderPromise: Promise<void> | null = null

/**
 * Loads the Razorpay Standard Checkout script on demand using a singleton promise.
 * Prevents duplicate <script> tags and clears failed promises so retries can succeed.
 */
export function loadRazorpayCheckoutScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(
      new Error('Razorpay Checkout can only be loaded in a browser.'),
    )
  }

  if (window.Razorpay) {
    return Promise.resolve()
  }

  if (loaderPromise) {
    return loaderPromise
  }

  loaderPromise = new Promise<void>((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${RAZORPAY_SCRIPT_SRC}"]`,
    )

    let settled = false
    const script = existingScript ?? document.createElement('script')

    const cleanup = () => {
      window.clearTimeout(timerId)
      script.removeEventListener('load', handleLoad)
      script.removeEventListener('error', handleError)
    }

    const fail = (message: string) => {
      if (settled) return
      settled = true
      cleanup()
      loaderPromise = null
      if (!existingScript && script.parentNode) {
        script.parentNode.removeChild(script)
      }
      reject(new Error(message))
    }

    const handleLoad = () => {
      if (settled) return
      if (window.Razorpay) {
        settled = true
        cleanup()
        resolve()
        return
      }
      fail('Razorpay Checkout loaded unexpectedly. Please refresh and try again.')
    }

    const handleError = () => {
      fail(
        'Unable to load Razorpay Checkout. Please check your connection or disable script blockers.',
      )
    }

    const timerId = window.setTimeout(() => {
      fail('Timed out while loading Razorpay Checkout. Please try again.')
    }, SCRIPT_TIMEOUT_MS)

    script.addEventListener('load', handleLoad)
    script.addEventListener('error', handleError)

    if (!existingScript) {
      script.src = RAZORPAY_SCRIPT_SRC
      script.async = true
      script.dataset.razorpayCheckout = 'true'
      document.head.appendChild(script)
    }
  })

  return loaderPromise
}
