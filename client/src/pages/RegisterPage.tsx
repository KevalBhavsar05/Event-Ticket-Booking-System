import { useMutation } from '@tanstack/react-query';
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/context/AuthContext';
import { ApiClientError } from '@/lib/api';
import { authService } from '@/services/api.services';
import {
  extractFieldErrors,
  registerFormSchema,
  RegisterFormValues,
} from '@/validators/auth.schema';

export function RegisterPage() {
  const { isAuthenticated, setSession } = useAuth();
  const navigate = useNavigate();

  const [values, setValues] = useState<RegisterFormValues>({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof RegisterFormValues, string>>
  >({});
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const registerMutation = useMutation({
    mutationFn: (payload: { name: string; email: string; password: string }) =>
      authService.register(payload),
    onSuccess: (data) => {
      setSession(data);
      toast.success(`Account created! Welcome, ${data.user.name}.`);
      navigate('/', { replace: true });
    },
    onError: (error) => {
      if (error instanceof ApiClientError) {
        if (error.details && error.details.length > 0) {
          const mapped: Partial<Record<keyof RegisterFormValues, string>> = {};
          for (const detail of error.details) {
            const key = detail.path as keyof RegisterFormValues;
            if (!mapped[key]) {
              mapped[key] = detail.message;
            }
          }
          setFieldErrors(mapped);
        }
        setFormError(error.message);
      } else {
        setFormError('Unable to create your account right now. Please try again.');
      }
    },
  });

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const updateField = (field: keyof RegisterFormValues, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);

    const parsed = registerFormSchema.safeParse(values);
    if (!parsed.success) {
      setFieldErrors(extractFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    registerMutation.mutate({
      name: parsed.data.name,
      email: parsed.data.email,
      password: parsed.data.password,
    });
  };

  return (
    <AuthShell
      eyebrow="Join EventPulse"
      headline="Reserve your seat before the curtain rises."
      subcopy="Create a free account in seconds to discover upcoming live events, lock in ticket pricing, and track every reservation."
    >
      <Card className="border border-border shadow-sm">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle className="font-display text-xl font-bold">Create your account</CardTitle>
          <CardDescription>
            Fill in your details below to get started with EventPulse.
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-2">
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="register-name">Full name</Label>
              <Input
                id="register-name"
                name="name"
                type="text"
                autoComplete="name"
                placeholder="Alex Rivera"
                className="h-10 text-sm md:text-sm"
                aria-invalid={Boolean(fieldErrors.name)}
                value={values.name}
                onChange={(e) => updateField('name', e.target.value)}
              />
              {fieldErrors.name && (
                <p className="text-xs text-destructive">{fieldErrors.name}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="register-email">Email address</Label>
              <Input
                id="register-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="alex@example.com"
                className="h-10 text-sm md:text-sm"
                aria-invalid={Boolean(fieldErrors.email)}
                value={values.email}
                onChange={(e) => updateField('email', e.target.value)}
              />
              {fieldErrors.email && (
                <p className="text-xs text-destructive">{fieldErrors.email}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="register-password">Password</Label>
              <div className="relative">
                <Input
                  id="register-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Minimum 6 characters"
                  className="h-10 pr-10 text-sm md:text-sm"
                  aria-invalid={Boolean(fieldErrors.password)}
                  value={values.password}
                  onChange={(e) => updateField('password', e.target.value)}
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
              {fieldErrors.password && (
                <p className="text-xs text-destructive">{fieldErrors.password}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="register-confirm-password">Confirm password</Label>
              <Input
                id="register-confirm-password"
                name="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Re-enter your password"
                className="h-10 text-sm md:text-sm"
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                value={values.confirmPassword}
                onChange={(e) => updateField('confirmPassword', e.target.value)}
              />
              {fieldErrors.confirmPassword && (
                <p className="text-xs text-destructive">{fieldErrors.confirmPassword}</p>
              )}
            </div>

            <Button
              type="submit"
              size="lg"
              className="h-10 w-full text-sm font-semibold"
              disabled={registerMutation.isPending}
            >
              {registerMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating account...
                </>
              ) : (
                <>
                  Create Account
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="justify-center bg-muted/40 text-xs text-muted-foreground">
          <span>
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-foreground underline underline-offset-4 transition-colors hover:text-primary-foreground"
            >
              Sign in
            </Link>
          </span>
        </CardFooter>
      </Card>
    </AuthShell>
  );
}
