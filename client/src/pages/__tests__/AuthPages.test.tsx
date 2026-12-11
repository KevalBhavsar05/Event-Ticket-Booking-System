import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '@/context/AuthContext';
import { ApiClientError } from '@/lib/api';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { authService } from '@/services/api.services';

vi.mock('@/services/api.services', () => ({
  authService: {
    login: vi.fn(),
    register: vi.fn(),
    me: vi.fn(),
  },
}));

function renderWithProviders(initialPath: string) {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false }, queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={[initialPath]}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/" element={<div>Events Dashboard Home</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

describe('Authentication UI (LoginPage & RegisterPage)', () => {
  it('validates LoginPage inputs before calling authService.login', async () => {
    renderWithProviders('/login');

    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText(/email is required/i)).toBeInTheDocument();
    expect(screen.getByText(/password is required/i)).toBeInTheDocument();
    expect(authService.login).not.toHaveBeenCalled();
  });

  it('fills demo credentials, signs in successfully, and redirects to dashboard', async () => {
    vi.mocked(authService.login).mockResolvedValueOnce({
      user: {
        id: 'u1',
        name: 'System Admin',
        email: 'admin@eventbooking.com',
        role: 'ADMIN',
        createdAt: '2026-12-11T00:00:00.000Z',
      },
      token: 'demo-jwt-token',
    });

    renderWithProviders('/login');

    fireEvent.click(screen.getByRole('button', { name: /demo admin/i }));
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(authService.login).toHaveBeenCalledWith({
        email: 'admin@eventbooking.com',
        password: 'Admin@123',
      });
    });

    expect(await screen.findByText('Events Dashboard Home')).toBeInTheDocument();
    expect(localStorage.getItem('eventpulse_jwt_token')).toBe('demo-jwt-token');
  });

  it('displays server error alert when LoginPage receives 401', async () => {
    vi.mocked(authService.login).mockRejectedValueOnce(
      new ApiClientError(401, 'UNAUTHORIZED', 'Invalid email or password')
    );

    renderWithProviders('/login');

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'wrong@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: 'badpass' },
    });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });

  it('validates mismatched passwords on RegisterPage and registers valid user', async () => {
    vi.mocked(authService.register).mockResolvedValueOnce({
      user: {
        id: 'u2',
        name: 'Alex Rivera',
        email: 'alex@example.com',
        role: 'USER',
        createdAt: '2026-12-11T00:00:00.000Z',
      },
      token: 'register-jwt-token',
    });

    renderWithProviders('/register');

    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: 'Alex Rivera' },
    });
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'alex@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: 'Secret123' },
    });
    fireEvent.change(screen.getByLabelText(/confirm password/i), {
      target: { value: 'Different123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();
    expect(authService.register).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/confirm password/i), {
      target: { value: 'Secret123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(authService.register).toHaveBeenCalledWith({
        name: 'Alex Rivera',
        email: 'alex@example.com',
        password: 'Secret123',
      });
    });

    expect(await screen.findByText('Events Dashboard Home')).toBeInTheDocument();
  });
});
