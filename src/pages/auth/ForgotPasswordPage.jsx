import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Boxes, Mail, ShieldCheck } from 'lucide-react'
import { AuthBrandPanel } from '@/components/AuthBrandPanel'
import {
  AlertBanner,
  Badge,
  Button,
  FormField,
} from '@/components/ui'
import { requestPasswordReset } from '@/services/authService'
import { validateEmail } from '@/utils/validation'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isEmailValid = Boolean(email.trim() && !validateEmail(email))

  const handleSubmit = async (event) => {
    event.preventDefault()
    const emailError = validateEmail(email)
    if (emailError) {
      setError(emailError)
      return
    }

    setIsSubmitting(true)
    setError('')
    setSuccessMessage('')
    try {
      const result = await requestPasswordReset(email)
      setSuccessMessage(result.message)
    } catch (err) {
      setError(err.message || 'Unable to process reset request.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen flex bg-white">
      <AuthBrandPanel />

      <div className="flex w-full lg:w-[44%] xl:w-[42%] flex-col justify-between border-l border-slate-200/80 bg-white px-6 py-6 sm:px-10 lg:px-12 xl:px-14">
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-slate-950 text-white shadow-xs">
              <Boxes className="h-4.5 w-4.5 text-teal-400" />
            </div>
            <div>
              <span className="text-sm font-semibold tracking-tight text-slate-950">
                StockFlow
              </span>
              <p className="text-[11px] text-slate-500">Account Recovery</p>
            </div>
          </div>

          <Badge tone="neutral">Mock Mode</Badge>
        </header>

        <main className="my-auto py-8">
          <div className="animate-sf-page mx-auto w-full max-w-[410px]">
            <Link
              to="/login"
              className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Login
            </Link>

            <h1 className="text-[26px] font-semibold tracking-[-0.025em] text-slate-950">
              Reset your password
            </h1>
            <p className="mt-1.5 mb-6 text-sm text-slate-500">
              Enter your registered email address (e.g.{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-mono text-slate-800">
                controller@stockflow.io
              </code>
              ) to simulate recovery.
            </p>

            {error && (
              <AlertBanner
                tone="error"
                message={error}
                onDismiss={() => setError('')}
                className="mb-5"
              />
            )}

            {successMessage ? (
              <div className="space-y-4">
                <AlertBanner
                  tone="success"
                  title="Reset instructions prepared"
                  message={`${successMessage} (Mock mode: no external email is sent.)`}
                />
                <Link to="/login" className="block">
                  <Button variant="outline" className="w-full" size="lg">
                    Return to Login
                  </Button>
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <FormField
                  id="reset-email"
                  label="Email address"
                  type="email"
                  icon={Mail}
                  placeholder="name@company.com"
                  required
                  valid={isEmailValid}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (error) setError('')
                  }}
                />
                <Button
                  type="submit"
                  loading={isSubmitting}
                  className="w-full"
                  size="lg"
                >
                  {isSubmitting ? 'Verifying account...' : 'Send Reset Instructions'}
                </Button>
              </form>
            )}
          </div>
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-teal-700" />
            Protected by dynamic role governance
          </span>
          <span>StockFlow IMS v2.4</span>
        </footer>
      </div>
    </div>
  )
}
