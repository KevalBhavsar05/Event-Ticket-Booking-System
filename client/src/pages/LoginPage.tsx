import { useMutation } from '@tanstack/react-query';
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2, Shield, User } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import backdropImage from '../../assets/Backdrop.png';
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
  loginFormSchema,
  LoginFormValues,
} from '@/validators/auth.schema';

export function LoginPage() {
  const { isAuthenticated, setSession } = useAuth();
  const navigate = useNavigate();

  const [values, setValues] = useState<LoginFormValues>({
    email: '',
    password: '',
  });
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof LoginFormValues, string>>>(
    {}
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const loginMutation = useMutation({
    mutationFn: (payload: LoginFormValues) => authService.login(payload),
    onSuccess: (data) => {
      setSession(data);
      toast.success(`Welcome back, ${data.user.name}!`);
      navigate('/', { replace: true });
    },
    onError: (error) => {
      if (error instanceof ApiClientError) {
        setFormError(error.message);
      } else {
        setFormError('Unable to sign in right now. Please try again.');
      }
    },
  });

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);

    const parsed = loginFormSchema.safeParse(values);
    if (!parsed.success) {
      setFieldErrors(extractFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    loginMutation.mutate(parsed.data);
  };

  const fillDemoAccount = (role: 'USER' | 'ADMIN') => {
    setFieldErrors({});
    setFormError(null);
    if (role === 'ADMIN') {
      setValues({ email: 'admin@eventbooking.com', password: 'Admin@123' });
    } else {
      setValues({ email: 'user@eventbooking.com', password: 'User@123' });
    }
  };

  return (
    <AuthShell
      eyebrow="EventPulse Access"
      headline="Front-row access to every upcoming event."
      subcopy="Sign in to browse live concerts, conferences, sports, and theatre shows—and manage all your ticket bookings in one place."
      backdropImage={backdropImage}
    >
      <Card className="border border-border shadow-sm">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle className="font-display text-xl font-bold">Sign in to your account</CardTitle>
          <CardDescription>
            Enter your email and password to continue to EventPulse.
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
              <Label htmlFor="login-email">Email address</Label>
              <Input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                className="h-10 text-sm md:text-sm"
                aria-invalid={Boolean(fieldErrors.email)}
                value={values.email}
                onChange={(e) => {
                  setValues((prev) => ({ ...prev, email: e.target.value }));
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({ ...prev, email: undefined }));
                  }
                }}
              />
              {fieldErrors.email && (
                <p className="text-xs text-destructive">{fieldErrors.email}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="login-password">Password</Label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className="h-10 pr-10 text-sm md:text-sm"
                  aria-invalid={Boolean(fieldErrors.password)}
                  value={values.password}
                  onChange={(e) => {
                    setValues((prev) => ({ ...prev, password: e.target.value }));
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: undefined }));
                    }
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
              {fieldErrors.password && (
                <p className="text-xs text-destructive">{fieldErrors.password}</p>
              )}
            </div>

            <Button
              type="submit"
              variant="default"
              size="lg"
              className="h-10 w-full text-sm font-semibold"
              disabled={loginMutation.isPending}
            >
              {loginMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </form>

          {/* Demo Account Quick-Fill */}
          <div className="mt-5 border-t border-border pt-4">
            <p className="mb-2.5 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
              Quick-Fill Demo Accounts
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 justify-center text-xs"
                onClick={() => fillDemoAccount('USER')}
              >
                <User className="h-3.5 w-3.5" />
                Demo User
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 justify-center text-xs"
                onClick={() => fillDemoAccount('ADMIN')}
              >
                <Shield className="h-3.5 w-3.5" />
                Demo Admin
              </Button>
            </div>
          </div>
        </CardContent>

        <CardFooter className="justify-center bg-muted/40 text-xs text-muted-foreground">
          <span>
            New to EventPulse?{' '}
            <Link
              to="/register"
              className="font-semibold text-foreground underline underline-offset-4 transition-colors hover:text-primary-foreground"
            >
              Create an account
            </Link>
          </span>
        </CardFooter>
      </Card>
    </AuthShell>
  );
}
