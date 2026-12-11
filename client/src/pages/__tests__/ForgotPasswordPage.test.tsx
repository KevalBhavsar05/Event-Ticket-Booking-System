import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '@/context/AuthContext';
import { ApiClientError } from '@/lib/api';
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage';
import { LoginPage } from '@/pages/LoginPage';
import { authService } from '@/services/api.services';

vi.mock('@/services/api.services', () => ({
  authService: {
    login: vi.fn(),
    register: vi.fn(),
    me: vi.fn(),
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
  },
}));

function renderForgotFlow(initialPath = '/forgot-password') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={[initialPath]}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route
              path="/reset-password"
              element={<ForgotPasswordPage initialStep="reset" />}
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

describe('ForgotPasswordPage (2-step OTP request & password reset)', () => {
  it('links from LoginPage to ForgotPasswordPage and requests OTP via forgotPassword', async () => {
    vi.mocked(authService.forgotPassword).mockResolvedValueOnce({
      message: 'If an account with that email exists, a password reset OTP has been sent.',
    });

    renderForgotFlow('/login');

    fireEvent.click(screen.getByRole('link', { name: /forgot password\?/i }));
    expect(await screen.findByText(/forgot your password\?/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'alex@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: /send reset otp/i }));

    await waitFor(() => {
      expect(authService.forgotPassword).toHaveBeenCalledWith({
        email: 'alex@example.com',
      });
    });

    expect(await screen.findByText(/enter otp & new password/i)).toBeInTheDocument();
  });

  it('validates OTP format and matching passwords, confirms reset, and redirects to login', async () => {
    vi.mocked(authService.resetPassword).mockResolvedValueOnce({
      message: 'Password has been reset successfully',
    });

    renderForgotFlow('/reset-password');

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'alex@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/6-digit otp/i), {
      target: { value: '123' },
    });
    fireEvent.change(screen.getByLabelText(/^new password$/i), {
      target: { value: 'NewSecret123' },
    });
    fireEvent.change(screen.getByLabelText(/confirm new password/i), {
      target: { value: 'Mismatch123' },
    });

    fireEvent.click(screen.getByRole('button', { name: /reset password/i }));

    expect(await screen.findByText(/otp must be a 6-digit numeric code/i)).toBeInTheDocument();
    expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    expect(authService.resetPassword).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/6-digit otp/i), {
      target: { value: '654321' },
    });
    fireEvent.change(screen.getByLabelText(/confirm new password/i), {
      target: { value: 'NewSecret123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /reset password/i }));

    expect(await screen.findByText(/update your account password\?/i)).toBeInTheDocument();
    expect(authService.resetPassword).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /confirm password reset/i }));

    await waitFor(() => {
      expect(authService.resetPassword).toHaveBeenCalledWith({
        email: 'alex@example.com',
        otp: '654321',
        newPassword: 'NewSecret123',
      });
    });

    expect(await screen.findByText(/sign in to your account/i)).toBeInTheDocument();
  });

  it('shows server error alert when OTP is invalid or expired', async () => {
    vi.mocked(authService.resetPassword).mockRejectedValueOnce(
      new ApiClientError(400, 'BAD_REQUEST', 'Invalid or expired OTP')
    );

    renderForgotFlow('/reset-password');

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'alex@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/6-digit otp/i), {
      target: { value: '000000' },
    });
    fireEvent.change(screen.getByLabelText(/^new password$/i), {
      target: { value: 'NewSecret123' },
    });
    fireEvent.change(screen.getByLabelText(/confirm new password/i), {
      target: { value: 'NewSecret123' },
    });

    fireEvent.click(screen.getByRole('button', { name: /reset password/i }));
    fireEvent.click(await screen.findByRole('button', { name: /confirm password reset/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid or expired OTP');
  });
});
