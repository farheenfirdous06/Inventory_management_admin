import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Boxes,
  HelpCircle,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { AuthBrandPanel } from '@/components/AuthBrandPanel'
import {
  AlertBanner,
  Badge,
  Button,
  Checkbox,
  FormField,
  Modal,
} from '@/components/ui'
import { PENDING_ACCOUNT_STATUS } from '@/data/mockRoles'
import { useAuth } from '@/hooks/useAuth'
import { getDemoAccountsWithRoles } from '@/services/authService'
import {
  getAuthenticatedHomePath,
  validateEmail,
  validateLoginForm,
} from '@/utils/validation'

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const registeredNotice = location.state?.registeredEmail
    ? `Account created for ${location.state.registeredEmail}. Status: Pending Role Assignment.`
    : ''

  const [formData, setFormData] = useState({
    email: location.state?.registeredEmail || '',
    password: '',
    rememberMe: true,
  })
  const [errors, setErrors] = useState({})
  const [authError, setAuthError] = useState('')
  const [statusMessage, setStatusMessage] = useState(registeredNotice)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)

  const demoAccounts = useMemo(() => getDemoAccountsWithRoles(), [])
  const isEmailValid = Boolean(formData.email.trim() && !validateEmail(formData.email))

  const handleChange = (field) => (event) => {
    const value = field === 'rememberMe' ? event.target.checked : event.target.value
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }))
    }
    if (authError) setAuthError('')
  }

  const handleDemoFill = (demo) => {
    setFormData((prev) => ({
      ...prev,
      email: demo.email,
      password: demo.password,
    }))
    setErrors({})
    setAuthError('')
    setStatusMessage(
      demo.accountStatus === PENDING_ACCOUNT_STATUS
        ? `Filled pending sample account (${demo.email}).`
        : `Filled sample credentials for ${demo.assignedRole?.name || demo.email}.`,
    )
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const validationErrors = validateLoginForm(formData)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    setIsSubmitting(true)
    setAuthError('')
    setStatusMessage('')
    try {
      const authenticatedUser = await login(formData)
      const destination = getAuthenticatedHomePath(authenticatedUser)
      const intendedPath = location.state?.from?.pathname
      const safeTarget =
        authenticatedUser.accountStatus === PENDING_ACCOUNT_STATUS
          ? '/pending-approval'
          : intendedPath || destination
      navigate(safeTarget, { replace: true })
    } catch (err) {
      setAuthError(err.message || 'Unable to sign in. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen flex bg-white">
      {/* Left Product Showcase */}
      <AuthBrandPanel />

      {/* Right Form Rail */}
      <div className="flex w-full lg:w-[44%] xl:w-[42%] flex-col justify-between border-l border-slate-200/80 bg-white px-6 py-6 sm:px-10 lg:px-12 xl:px-14">
        {/* Brand Header */}
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-slate-950 text-white shadow-xs">
              <Boxes className="h-4.5 w-4.5 text-teal-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold tracking-tight text-slate-950">
                  StockFlow
                </span>
                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                  IMS
                </span>
              </div>
              <p className="text-[11px] text-slate-500">Enterprise Workspace</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
          >
            <HelpCircle className="h-3.5 w-3.5 text-teal-700" />
            Access Guide
          </button>
        </header>

        {/* Form Body */}
        <main className="my-auto py-8">
          <div className="animate-sf-page mx-auto w-full max-w-[410px]">
            {/* Segmented Mode Switcher */}
            <div className="mb-7 grid grid-cols-2 rounded-[10px] border border-slate-200/90 bg-slate-100/75 p-1">
              <div className="rounded-lg bg-white py-2 text-center text-xs font-semibold text-slate-950 shadow-2xs">
                Login
              </div>
              <Link
                to="/register"
                className="rounded-lg py-2 text-center text-xs font-medium text-slate-500 transition-colors hover:text-slate-900"
              >
                Register
              </Link>
            </div>

            <div className="mb-6">
              <h1 className="text-[26px] font-semibold tracking-[-0.025em] text-slate-950">
                Sign in to your account
              </h1>
              <p className="mt-1.5 text-sm text-slate-500">
                Enter your credentials to access your assigned inventory workspace.
              </p>
            </div>

            {statusMessage && (
              <AlertBanner
                tone="info"
                message={statusMessage}
                onDismiss={() => setStatusMessage('')}
                className="mb-5"
              />
            )}

            {authError && (
              <AlertBanner
                tone="error"
                title="Login failed"
                message={authError}
                onDismiss={() => setAuthError('')}
                className="mb-5"
              />
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <FormField
                id="login-email"
                label="Email address"
                type="email"
                icon={Mail}
                placeholder="name@company.com"
                autoComplete="email"
                required
                valid={isEmailValid}
                value={formData.email}
                onChange={handleChange('email')}
                error={errors.email}
              />

              <FormField
                id="login-password"
                label="Password"
                type="password"
                icon={Lock}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
                value={formData.password}
                onChange={handleChange('password')}
                error={errors.password}
              />

              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <Checkbox
                  id="login-remember"
                  checked={formData.rememberMe}
                  onChange={handleChange('rememberMe')}
                  label={<span className="text-xs font-medium text-slate-700">Remember me</span>}
                />

                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-teal-700 transition-colors hover:text-teal-800"
                >
                  Forgot password?
                </Link>
              </div>

              <Button
                type="submit"
                loading={isSubmitting}
                className="w-full mt-2"
                size="lg"
              >
                {isSubmitting ? 'Signing in...' : 'Login'}
                {!isSubmitting && <ArrowRight className="h-4 w-4" />}
              </Button>
            </form>

            {/* Quick-Fill Demo Accounts */}
            <div className="mt-7 border-t border-slate-200/80 pt-5">
              <div className="mb-3 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Sparkles className="h-3.5 w-3.5 text-teal-700" />
                  Quick-Fill Demo Accounts
                </span>
                <Badge tone="neutral">Mock Data</Badge>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {demoAccounts.map((demo) => {
                  const roleLabel =
                    demo.assignedRole?.name || 'Pending Role Assignment'
                  const isPending = demo.accountStatus === PENDING_ACCOUNT_STATUS
                  return (
                    <button
                      key={demo.id}
                      type="button"
                      onClick={() => handleDemoFill(demo)}
                      className={`group rounded-[10px] border border-slate-200 bg-slate-50/60 px-3 py-2.5 text-left transition-all duration-150 hover:border-slate-300 hover:bg-slate-100/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 cursor-pointer ${
                        isPending ? 'sm:col-span-2' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-semibold text-slate-900">
                          {roleLabel}
                        </span>
                        <span
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                            isPending ? 'bg-amber-500' : 'bg-emerald-500'
                          }`}
                        />
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500">
                        {demo.email}
                      </p>
                    </button>
                  )
                })}
              </div>
            </div>

            <p className="mt-6 text-center text-xs text-slate-500">
              Need an operator account?{' '}
              <Link
                to="/register"
                className="font-semibold text-slate-900 underline underline-offset-4 hover:text-teal-700"
              >
                Register here
              </Link>
            </p>
          </div>
        </main>

        {/* Bottom Governance Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-teal-700" />
            Protected by dynamic role governance
          </span>
          <span>StockFlow IMS v2.4</span>
        </footer>
      </div>

      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="Workspace Access Guide"
        description="How authentication and dynamic roles work in Phase 2"
        footer={<Button onClick={() => setHelpOpen(false)}>Got it</Button>}
      >
        <div className="space-y-3 text-xs leading-relaxed text-slate-600">
          <p>
            <strong className="text-slate-900">1. Sample Accounts:</strong> Click any account in the Quick-Fill Demo Accounts panel on the Login screen to test an active dynamic role or the Pending Role Assignment flow.
          </p>
          <p>
            <strong className="text-slate-900">2. New Registrations:</strong> Publicly registered accounts receive a default <em>Pending Role Assignment</em> status until an administrator assigns a dynamic role and permissions.
          </p>
        </div>
      </Modal>
    </div>
  )
}
