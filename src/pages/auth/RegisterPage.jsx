import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Boxes,
  Check,
  CheckCircle2,
  Clock,
  HelpCircle,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react'
import { AuthBrandPanel } from '@/components/AuthBrandPanel'
import {
  AlertBanner,
  Badge,
  Button,
  Checkbox,
  FormField,
  Modal,
  OtpVerificationBox,
} from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { generateMockOtp } from '@/services/authService'
import {
  getPasswordStrength,
  validateEmail,
  validatePhone,
  validateRegisterForm,
} from '@/utils/validation'

const INITIAL_FORM = {
  fullName: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
  acceptTerms: false,
}

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [formData, setFormData] = useState(INITIAL_FORM)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [termsOpen, setTermsOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [registrationResult, setRegistrationResult] = useState(null)

  const [emailVerification, setEmailVerification] = useState({
    verified: false,
    otpOpen: false,
    otpCode: '',
  })
  const [phoneVerification, setPhoneVerification] = useState({
    verified: false,
    otpOpen: false,
    otpCode: '',
  })

  const strength = useMemo(
    () => getPasswordStrength(formData.password),
    [formData.password],
  )

  const passwordRules = useMemo(
    () => [
      { label: '8+ characters', passed: strength.checks.minLength },
      { label: 'Uppercase', passed: strength.checks.hasUpper },
      { label: 'Number', passed: strength.checks.hasNumber },
      { label: 'Symbol', passed: strength.checks.hasSpecial },
    ],
    [strength],
  )

  const isNameValid = formData.fullName.trim().length >= 2
  const isEmailSyntaxValid = Boolean(
    formData.email.trim() && !validateEmail(formData.email),
  )
  const isPhoneSyntaxValid = Boolean(
    formData.phone.trim() && !validatePhone(formData.phone),
  )
  const passwordsMatch = Boolean(
    formData.confirmPassword && formData.confirmPassword === formData.password,
  )

  const handleChange = (field) => (event) => {
    const value = field === 'acceptTerms' ? event.target.checked : event.target.value
    setFormData((prev) => ({ ...prev, [field]: value }))

    if (field === 'email') {
      setEmailVerification({ verified: false, otpOpen: false, otpCode: '' })
    } else if (field === 'phone') {
      setPhoneVerification({ verified: false, otpOpen: false, otpCode: '' })
    }

    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }))
    }
    if (submitError) setSubmitError('')
  }

  const handleStartEmailOtp = () => {
    const emailError = validateEmail(formData.email)
    if (emailError) {
      setErrors((prev) => ({ ...prev, email: emailError }))
      return
    }
    setErrors((prev) => ({ ...prev, email: '' }))
    setEmailVerification({
      verified: false,
      otpOpen: true,
      otpCode: generateMockOtp(),
    })
  }

  const handleStartPhoneOtp = () => {
    const phoneError = validatePhone(formData.phone)
    if (phoneError) {
      setErrors((prev) => ({ ...prev, phone: phoneError }))
      return
    }
    setErrors((prev) => ({ ...prev, phone: '' }))
    setPhoneVerification({
      verified: false,
      otpOpen: true,
      otpCode: generateMockOtp(),
    })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const validationErrors = validateRegisterForm({
      ...formData,
      emailVerified: emailVerification.verified,
      phoneVerified: phoneVerification.verified,
    })
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    setIsSubmitting(true)
    setSubmitError('')
    try {
      const result = await register(formData)
      setRegistrationResult(result)
    } catch (err) {
      setSubmitError(err.message || 'Unable to register account. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetForm = () => {
    setRegistrationResult(null)
    setFormData(INITIAL_FORM)
    setErrors({})
    setSubmitError('')
    setEmailVerification({ verified: false, otpOpen: false, otpCode: '' })
    setPhoneVerification({ verified: false, otpOpen: false, otpCode: '' })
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
              <p className="text-[11px] text-slate-500">Operator Onboarding</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
          >
            <HelpCircle className="h-3.5 w-3.5 text-teal-700" />
            Role Policy
          </button>
        </header>

        {/* Form Body */}
        <main className="my-auto py-7">
          <div className="animate-sf-page mx-auto w-full max-w-[440px]">
            {/* Segmented Mode Switcher */}
            <div className="mb-7 grid grid-cols-2 rounded-[10px] border border-slate-200/90 bg-slate-100/75 p-1">
              <Link
                to="/login"
                className="rounded-lg py-2 text-center text-xs font-medium text-slate-500 transition-colors hover:text-slate-900"
              >
                Login
              </Link>
              <div className="rounded-lg bg-white py-2 text-center text-xs font-semibold text-slate-950 shadow-2xs">
                Register
              </div>
            </div>

            {registrationResult ? (
              <div className="animate-sf-page space-y-5">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <div>
                    <Badge tone="warning" dot>
                      Pending Role Assignment
                    </Badge>
                    <h1 className="mt-2 text-xl font-semibold tracking-tight text-slate-950">
                      Registration submitted
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                      {registrationResult.message}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Full name</span>
                    <span className="font-semibold text-slate-900">
                      {registrationResult.user.fullName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Email address</span>
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                      {registrationResult.user.email}
                      <Badge tone="success">Verified</Badge>
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Phone number</span>
                    <span className="inline-flex items-center gap-1.5 font-medium tabular-nums text-slate-800">
                      {registrationResult.user.phone}
                      <Badge tone="success">Verified</Badge>
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5">
                    <span className="text-slate-500">Account status</span>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-amber-700">
                      <Clock className="h-3.5 w-3.5" />
                      Pending Role &amp; Permission Assignment
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <Button
                    className="flex-1"
                    size="lg"
                    onClick={() =>
                      navigate('/login', {
                        state: { registeredEmail: registrationResult.user.email },
                      })
                    }
                  >
                    Proceed to Login
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="lg" onClick={resetForm}>
                    Register Another
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="mb-6">
                  <h1 className="text-[26px] font-semibold tracking-[-0.025em] text-slate-950">
                    Create your account
                  </h1>
                  <p className="mt-1.5 text-sm text-slate-500">
                    Verify your email and phone via OTP to submit your profile for role assignment.
                  </p>
                </div>

                {submitError && (
                  <AlertBanner
                    tone="error"
                    title="Registration failed"
                    message={submitError}
                    onDismiss={() => setSubmitError('')}
                    className="mb-5"
                  />
                )}

                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  <FormField
                    id="reg-name"
                    label="Full name"
                    icon={User}
                    placeholder="Priya Nair"
                    autoComplete="name"
                    required
                    valid={isNameValid}
                    value={formData.fullName}
                    onChange={handleChange('fullName')}
                    error={errors.fullName}
                  />

                  {/* Email address + OTP verification */}
                  <div className="space-y-2.5">
                    <FormField
                      id="reg-email"
                      label="Email address"
                      type="email"
                      icon={Mail}
                      placeholder="priya@company.com"
                      autoComplete="email"
                      required
                      valid={emailVerification.verified && isEmailSyntaxValid}
                      value={formData.email}
                      onChange={handleChange('email')}
                      error={errors.email}
                      rightAction={
                        emailVerification.verified ? (
                          <Badge tone="success" dot>
                            Email Verified
                          </Badge>
                        ) : (
                          <button
                            type="button"
                            onClick={handleStartEmailOtp}
                            className="rounded-md border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800 transition-colors hover:bg-teal-100 cursor-pointer"
                          >
                            {emailVerification.otpOpen ? 'OTP Sent' : 'Verify & Get OTP'}
                          </button>
                        )
                      }
                    />

                    {emailVerification.otpOpen && !emailVerification.verified && (
                      <OtpVerificationBox
                        channelLabel="Email"
                        targetValue={formData.email.trim()}
                        generatedOtp={emailVerification.otpCode}
                        onVerifySuccess={() => {
                          setEmailVerification((prev) => ({
                            ...prev,
                            verified: true,
                            otpOpen: false,
                          }))
                          setErrors((prev) => ({ ...prev, email: '' }))
                        }}
                        onResend={() =>
                          setEmailVerification((prev) => ({
                            ...prev,
                            otpCode: generateMockOtp(),
                          }))
                        }
                        onCancel={() =>
                          setEmailVerification((prev) => ({
                            ...prev,
                            otpOpen: false,
                          }))
                        }
                      />
                    )}
                  </div>

                  {/* Phone number + Dummy OTP verification */}
                  <div className="space-y-2.5">
                    <FormField
                      id="reg-phone"
                      label="Phone number"
                      type="tel"
                      icon={Phone}
                      placeholder="+91 98201 44100"
                      autoComplete="tel"
                      required
                      valid={phoneVerification.verified && isPhoneSyntaxValid}
                      value={formData.phone}
                      onChange={handleChange('phone')}
                      error={errors.phone}
                      rightAction={
                        phoneVerification.verified ? (
                          <Badge tone="success" dot>
                            Phone Verified
                          </Badge>
                        ) : (
                          <button
                            type="button"
                            onClick={handleStartPhoneOtp}
                            className="rounded-md border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800 transition-colors hover:bg-teal-100 cursor-pointer"
                          >
                            {phoneVerification.otpOpen ? 'OTP Sent' : 'Verify & Get OTP'}
                          </button>
                        )
                      }
                    />

                    {phoneVerification.otpOpen && !phoneVerification.verified && (
                      <OtpVerificationBox
                        channelLabel="Phone"
                        targetValue={formData.phone.trim()}
                        generatedOtp={phoneVerification.otpCode}
                        onVerifySuccess={() => {
                          setPhoneVerification((prev) => ({
                            ...prev,
                            verified: true,
                            otpOpen: false,
                          }))
                          setErrors((prev) => ({ ...prev, phone: '' }))
                        }}
                        onResend={() =>
                          setPhoneVerification((prev) => ({
                            ...prev,
                            otpCode: generateMockOtp(),
                          }))
                        }
                        onCancel={() =>
                          setPhoneVerification((prev) => ({
                            ...prev,
                            otpOpen: false,
                          }))
                        }
                      />
                    )}
                  </div>

                  <FormField
                    id="reg-password"
                    label="Password"
                    type="password"
                    icon={Lock}
                    placeholder="Min. 8 characters"
                    autoComplete="new-password"
                    required
                    value={formData.password}
                    onChange={handleChange('password')}
                    error={errors.password}
                  />

                  {formData.password && (
                    <div className="animate-sf-dropdown rounded-[10px] border border-slate-200 bg-slate-50/80 p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-600">
                          Password strength
                        </span>
                        <span className="font-semibold text-slate-900">
                          {strength.label}
                        </span>
                      </div>
                      <div className="grid grid-cols-5 gap-1.5">
                        {[1, 2, 3, 4, 5].map((step) => (
                          <div
                            key={step}
                            className={`h-1.5 rounded-full transition-colors duration-200 ${
                              step <= strength.score
                                ? strength.colorClass
                                : 'bg-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {passwordRules.map((rule) => (
                          <span
                            key={rule.label}
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors ${
                              rule.passed
                                ? 'bg-emerald-100/80 text-emerald-800'
                                : 'bg-slate-200/70 text-slate-500'
                            }`}
                          >
                            {rule.passed && <Check className="h-3 w-3" />}
                            {rule.label}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <FormField
                    id="reg-confirm-password"
                    label="Confirm password"
                    type="password"
                    icon={Lock}
                    placeholder="Re-enter your password"
                    autoComplete="new-password"
                    required
                    value={formData.confirmPassword}
                    onChange={handleChange('confirmPassword')}
                    error={errors.confirmPassword}
                    rightAction={
                      passwordsMatch && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                          <Check className="h-3 w-3" />
                          Matches
                        </span>
                      )
                    }
                  />

                  <div className="flex items-start gap-2.5 rounded-[10px] border border-slate-200/90 bg-slate-50/80 px-3.5 py-2.5 text-xs text-slate-600">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                    <p className="leading-relaxed">
                      Default state:{' '}
                      <span className="font-semibold text-slate-900">
                        Pending Role Assignment
                      </span>
                      . Dynamic roles are assigned later by an administrator.
                    </p>
                  </div>

                  <Checkbox
                    id="reg-terms"
                    checked={formData.acceptTerms}
                    onChange={handleChange('acceptTerms')}
                    error={errors.acceptTerms}
                    label={
                      <span className="text-xs text-slate-600">
                        I accept the{' '}
                        <button
                          type="button"
                          onClick={() => setTermsOpen(true)}
                          className="font-semibold text-slate-900 underline underline-offset-2 hover:text-teal-700 cursor-pointer"
                        >
                          Terms and Conditions
                        </button>{' '}
                        for StockFlow IMS workspace access.
                      </span>
                    }
                  />

                  <Button
                    type="submit"
                    loading={isSubmitting}
                    className="w-full"
                    size="lg"
                  >
                    {isSubmitting ? 'Creating account...' : 'Register'}
                    {!isSubmitting && <ArrowRight className="h-4 w-4" />}
                  </Button>
                </form>

                <p className="mt-6 text-center text-xs text-slate-500">
                  Already have an account?{' '}
                  <Link
                    to="/login"
                    className="font-semibold text-slate-900 underline underline-offset-4 hover:text-teal-700"
                  >
                    Login
                  </Link>
                </p>
              </>
            )}
          </div>
        </main>

        {/* Bottom Governance Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-teal-700" />
            Self-selected roles disabled • Admin-controlled provisioning
          </span>
          <span>StockFlow IMS v2.4</span>
        </footer>
      </div>

      <Modal
        open={termsOpen}
        onClose={() => setTermsOpen(false)}
        title="Workspace Terms and Conditions"
        description="StockFlow IMS Commercial Access Policy"
        footer={
          <>
            <Button variant="outline" onClick={() => setTermsOpen(false)}>
              Close
            </Button>
            <Button
              onClick={() => {
                setFormData((prev) => ({ ...prev, acceptTerms: true }))
                setErrors((prev) => ({ ...prev, acceptTerms: '' }))
                setTermsOpen(false)
              }}
            >
              Accept &amp; Continue
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-xs leading-relaxed text-slate-600">
          <p>
            <strong className="text-slate-900">1. Account Provisioning:</strong> Public registration creates an account in a pending state. Access to operational modules requires role and permission assignment by an authorized administrator.
          </p>
          <p>
            <strong className="text-slate-900">2. Credential Security:</strong> Operators must safeguard login credentials and avoid sharing session tokens across warehouse terminals.
          </p>
          <p>
            <strong className="text-slate-900">3. Audit Compliance:</strong> All inventory adjustments, receipts, and dispatches executed after role activation are attributed to your verified user profile.
          </p>
        </div>
      </Modal>

      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="Dynamic Role & Provisioning Policy"
        description="Why role selection is omitted from public registration"
        footer={<Button onClick={() => setHelpOpen(false)}>Close</Button>}
      >
        <div className="space-y-3 text-xs leading-relaxed text-slate-600">
          <p>
            To protect enterprise inventory integrity, public users cannot choose or elevate their own operational roles during sign-up.
          </p>
          <p>
            After you verify your email and phone number via OTP and register, your profile enters a <strong>Pending Role Assignment</strong> queue until an administrator assigns a dynamic role and permission set.
          </p>
        </div>
      </Modal>
    </div>
  )
}
