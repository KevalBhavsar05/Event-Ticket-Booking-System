import { useMutation } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
  RotateCw,
} from 'lucide-react';
import { FormEvent, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { AuthShell } from '@/components/auth/AuthShell';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ConfirmActionDialog } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/context/AuthContext';
import { ApiClientError } from '@/lib/api';
import { authService } from '@/services/api.services';
import {
  extractFieldErrors,
  forgotPasswordFormSchema,
  resetPasswordFormSchema,
  ResetPasswordFormValues,
} from '@/validators/auth.schema';

interface ForgotPasswordPageProps {
  initialStep?: 'request' | 'reset';
}

export function ForgotPasswordPage({ initialStep = 'request' }: ForgotPasswordPageProps) {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState<'request' | 'reset'>(initialStep);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof ResetPasswordFormValues, string>>
  >({});
  const [formError, setFormError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const forgotMutation = useMutation({
    mutationFn: (payload: { email: string }) => authService.forgotPassword(payload),
    onSuccess: (data) => {
      setFormError(null);
      setInfoMessage(data.message);
      setStep('reset');
      toast.success('Verification OTP sent! Check your inbox.');
    },
    onError: (error) => {
      if (error instanceof ApiClientError) {
        setFormError(error.message);
      } else {
        setFormError('Unable to send password reset OTP. Please try again.');
      }
    },
  });

  const resetMutation = useMutation({
    mutationFn: (payload: { email: string; otp: string; newPassword: string }) =>
      authService.resetPassword(payload),
    onSuccess: (data) => {
      setConfirmResetOpen(false);
      toast.success(data.message || 'Password has been reset successfully.');
      navigate('/login', { replace: true });
    },
    onError: (error) => {
      setConfirmResetOpen(false);
      if (error instanceof ApiClientError) {
        setFormError(error.message);
      } else {
        setFormError('Unable to reset password right now. Please try again.');
      }
    },
  });

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const clearFieldError = (field: keyof ResetPasswordFormValues) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleRequestSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);

    const parsed = forgotPasswordFormSchema.safeParse({ email });
    if (!parsed.success) {
      setFieldErrors(extractFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    forgotMutation.mutate(parsed.data);
  };

  const handleResetSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);

    const parsed = resetPasswordFormSchema.safeParse({
      email,
      otp,
      newPassword,
      confirmPassword,
    });
    if (!parsed.success) {
      setFieldErrors(extractFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    setConfirmResetOpen(true);
  };

  const handleConfirmReset = () => {
    resetMutation.mutate({
      email: email.trim().toLowerCase(),
      otp: otp.trim(),
      newPassword,
    });
  };

  return (
    <AuthShell
      eyebrow="Account Recovery"
      headline="Recover access to your EventPulse account."
      subcopy="We'll email a one-time 6-digit verification code valid for 10 minutes so you can securely set a new password."
    >
      <Card className="border border-border shadow-sm">
        <CardHeader className="border-b border-border pb-4">
          <div className="mb-1 flex items-center gap-2 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
            <span
              className={
                step === 'request' ? 'font-semibold text-foreground' : 'text-muted-foreground'
              }
            >
              1. Request OTP
            </span>
            <span>/</span>
            <span
              className={
                step === 'reset' ? 'font-semibold text-foreground' : 'text-muted-foreground'
              }
            >
              2. Reset Password
            </span>
          </div>
          <CardTitle className="font-display text-xl font-bold">
            {step === 'request' ? 'Forgot your password?' : 'Enter OTP & new password'}
          </CardTitle>
          <CardDescription>
            {step === 'request'
              ? 'Enter the email associated with your account to receive a 6-digit OTP.'
              : 'Enter the 6-digit code sent to your email and choose a new password.'}
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-2">
          {formError && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2.5 border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs text-destructive"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {infoMessage && step === 'reset' && (
            <div className="mb-4 flex items-start gap-2.5 border border-primary/40 bg-primary/15 px-3 py-2.5 text-xs text-foreground">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary-foreground" />
              <span>{infoMessage}</span>
            </div>
          )}

          {step === 'request' ? (
            <form onSubmit={handleRequestSubmit} noValidate className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="forgot-email">Email address</Label>
                <Input
                  id="forgot-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  className="h-10 text-sm md:text-sm"
                  aria-invalid={Boolean(fieldErrors.email)}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFieldError('email');
                  }}
                />
                {fieldErrors.email && (
                  <p className="text-xs text-destructive">{fieldErrors.email}</p>
                )}
              </div>

              <Button
                type="submit"
                size="lg"
                className="h-10 w-full text-sm font-semibold"
                disabled={forgotMutation.isPending}
              >
                {forgotMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Sending OTP...
                  </>
                ) : (
                  <>
                    Send Reset OTP
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>

              <div className="pt-1 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setFormError(null);
                    setFieldErrors({});
                    setStep('reset');
                  }}
                  className="text-xs text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
                >
                  Already have an OTP? Enter it here
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleResetSubmit} noValidate className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="reset-email">Email address</Label>
                <Input
                  id="reset-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  className="h-10 text-sm md:text-sm"
                  aria-invalid={Boolean(fieldErrors.email)}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFieldError('email');
                  }}
                />
                {fieldErrors.email && (
                  <p className="text-xs text-destructive">{fieldErrors.email}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="reset-otp">6-Digit OTP</Label>
                  <button
                    type="button"
                    disabled={forgotMutation.isPending || !email.trim()}
                    onClick={() => {
                      const parsed = forgotPasswordFormSchema.safeParse({ email });
                      if (parsed.success) {
                        forgotMutation.mutate(parsed.data);
                      } else {
                        setFieldErrors(extractFieldErrors(parsed.error));
                      }
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground disabled:opacity-50"
                  >
                    <RotateCw
                      className={`h-3 w-3 ${forgotMutation.isPending ? 'animate-spin' : ''}`}
                    />
                    Resend OTP
                  </button>
                </div>
                <Input
                  id="reset-otp"
                  name="otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="123456"
                  className="h-10 font-mono text-base tracking-[0.35em] md:text-base"
                  aria-invalid={Boolean(fieldErrors.otp)}
                  value={otp}
                  onChange={(e) => {
                    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 6);
                    setOtp(digitsOnly);
                    clearFieldError('otp');
                  }}
                />
                {fieldErrors.otp && (
                  <p className="text-xs text-destructive">{fieldErrors.otp}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reset-new-password">New password</Label>
                <div className="relative">
                  <Input
                    id="reset-new-password"
                    name="newPassword"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Minimum 6 characters"
                    className="h-10 pr-10 text-sm md:text-sm"
                    aria-invalid={Boolean(fieldErrors.newPassword)}
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      clearFieldError('newPassword');
                    }}
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {fieldErrors.newPassword && (
                  <p className="text-xs text-destructive">{fieldErrors.newPassword}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reset-confirm-password">Confirm new password</Label>
                <Input
                  id="reset-confirm-password"
                  name="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter your new password"
                  className="h-10 text-sm md:text-sm"
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    clearFieldError('confirmPassword');
                  }}
                />
                {fieldErrors.confirmPassword && (
                  <p className="text-xs text-destructive">{fieldErrors.confirmPassword}</p>
                )}
              </div>

              <Button
                type="submit"
                size="lg"
                className="h-10 w-full text-sm font-semibold"
                disabled={resetMutation.isPending}
              >
                <KeyRound className="h-4 w-4" />
                Reset Password
              </Button>
            </form>
          )}
        </CardContent>

        <CardFooter className="justify-center bg-muted/40 text-xs text-muted-foreground">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 font-semibold text-foreground underline underline-offset-4 transition-colors hover:text-primary-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Sign In
          </Link>
        </CardFooter>
      </Card>

      <ConfirmActionDialog
        open={confirmResetOpen}
        onOpenChange={setConfirmResetOpen}
        eyebrow="Confirm Password Reset"
        title="Update your account password?"
        description={
          <>
            This will replace the password for{' '}
            <strong className="text-foreground">{email.trim().toLowerCase()}</strong> and
            invalidate this OTP immediately.
          </>
        }
        cancelLabel="Back"
        confirmLabel="Confirm Password Reset"
        isPending={resetMutation.isPending}
        onConfirm={handleConfirmReset}
      />
    </AuthShell>
  );
}
