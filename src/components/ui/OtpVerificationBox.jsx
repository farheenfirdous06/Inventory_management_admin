import { useEffect, useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, RefreshCw, ShieldCheck, X } from 'lucide-react'
import { Button } from '@/components/Button'

const OTP_LENGTH = 6
const RESEND_SECONDS = 30

export function OtpVerificationBox({
  channelLabel,
  targetValue,
  generatedOtp,
  onVerifySuccess,
  onResend,
  onCancel,
}) {
  const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(''))
  const [error, setError] = useState('')
  const [isVerifying, setIsVerifying] = useState(false)
  const [cooldown, setCooldown] = useState(RESEND_SECONDS)
  const inputRefs = useRef([])

  useEffect(() => {
    inputRefs.current[0]?.focus()
  }, [])

  useEffect(() => {
    if (cooldown <= 0) return undefined
    const timer = setTimeout(() => setCooldown((prev) => prev - 1), 1000)
    return () => clearTimeout(timer)
  }, [cooldown])

  const handleDigitChange = (index, rawValue) => {
    const cleaned = rawValue.replace(/\D/g, '')
    if (!cleaned) {
      const next = [...digits]
      next[index] = ''
      setDigits(next)
      setError('')
      return
    }

    if (cleaned.length > 1) {
      const pasted = cleaned.slice(0, OTP_LENGTH).split('')
      const next = Array(OTP_LENGTH).fill('')
      pasted.forEach((char, idx) => {
        next[idx] = char
      })
      setDigits(next)
      setError('')
      const focusIdx = Math.min(pasted.length, OTP_LENGTH - 1)
      inputRefs.current[focusIdx]?.focus()
      return
    }

    const next = [...digits]
    next[index] = cleaned
    setDigits(next)
    setError('')
    if (index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus()
    }
  }

  const handleKeyDown = (index, event) => {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus()
    } else if (event.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus()
    } else if (event.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus()
    }
  }

  const handleVerify = async () => {
    const entered = digits.join('')
    if (entered.length < OTP_LENGTH) {
      setError('Enter the full 6-digit verification code.')
      return
    }

    setIsVerifying(true)
    setError('')
    await new Promise((resolve) => setTimeout(resolve, 250))

    if (entered !== generatedOtp) {
      setIsVerifying(false)
      setError('Invalid verification code. Check the on-screen OTP and try again.')
      return
    }

    setIsVerifying(false)
    onVerifySuccess()
  }

  const handleResend = () => {
    if (cooldown > 0) return
    setDigits(Array(OTP_LENGTH).fill(''))
    setError('')
    setCooldown(RESEND_SECONDS)
    onResend()
    inputRefs.current[0]?.focus()
  }

  const handleQuickFill = () => {
    setDigits(generatedOtp.split(''))
    setError('')
  }

  return (
    <div className="animate-sf-dropdown rounded-xl border border-teal-200/90 bg-teal-50/40 p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
          <div>
            <p className="text-xs font-semibold text-slate-900">
              Verify {channelLabel}
            </p>
            <p className="text-[11px] text-slate-600">
              Enter the 6-digit OTP for{' '}
              <span className="font-medium text-slate-900">{targetValue}</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label={`Cancel ${channelLabel} verification`}
          className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-white hover:text-slate-700 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* On-screen Mock OTP display for Phase 2 */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-teal-200/80 bg-white px-3 py-2 text-xs shadow-2xs">
        <span className="text-slate-600">
          On-Screen {channelLabel} OTP:{' '}
          <strong className="font-mono text-sm font-semibold tracking-widest text-teal-800">
            {generatedOtp}
          </strong>
        </span>
        <button
          type="button"
          onClick={handleQuickFill}
          className="rounded-md bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-800 transition-colors hover:bg-teal-100 cursor-pointer"
        >
          Auto-fill OTP
        </button>
      </div>

      {/* 6-digit segmented OTP inputs */}
      <div className="flex items-center justify-between gap-1.5 sm:gap-2">
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(el) => {
              inputRefs.current[index] = el
            }}
            type="text"
            inputMode="numeric"
            maxLength={6}
            aria-label={`${channelLabel} OTP digit ${index + 1}`}
            value={digit}
            onChange={(e) => handleDigitChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            className={`h-10 w-full max-w-[48px] rounded-[10px] border bg-white text-center font-mono text-sm font-semibold text-slate-900 shadow-2xs transition-all focus:outline-none focus:ring-4 ${
              error
                ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/12'
                : 'border-slate-200 focus:border-slate-900 focus:ring-slate-900/8'
            }`}
          />
        ))}
      </div>

      {error && (
        <p
          role="alert"
          className="flex items-center gap-1.5 text-xs font-medium text-rose-600"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <button
          type="button"
          disabled={cooldown > 0}
          onClick={handleResend}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 transition-colors hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className="h-3 w-3" />
          {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
        </button>

        <Button
          type="button"
          size="sm"
          loading={isVerifying}
          onClick={handleVerify}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Verify Code
        </Button>
      </div>
    </div>
  )
}
