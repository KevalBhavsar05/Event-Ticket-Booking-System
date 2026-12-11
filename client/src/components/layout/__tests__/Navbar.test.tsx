import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { Navbar } from '@/components/layout/Navbar';
import { AuthProvider } from '@/context/AuthContext';
import { authService } from '@/services/api.services';

vi.mock('@/services/api.services', () => ({
  authService: {
    me: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
  },
}));

describe('Navbar Sign Out confirmation', () => {
  it('asks for confirmation before signing the user out and clears session on confirm', async () => {
    localStorage.setItem('eventpulse_jwt_token', 'existing-token');
    vi.mocked(authService.me).mockResolvedValueOnce({
      user: {
        id: 'u-1',
        name: 'Alex Rivera',
        email: 'user@eventbooking.com',
        role: 'USER',
        createdAt: '2026-12-11T00:00:00.000Z',
      },
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/']}>
          <Navbar />
          <Routes>
            <Route path="/" element={<div>Dashboard</div>} />
            <Route path="/login" element={<div>Login Screen</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    const signOutBtn = await screen.findByRole('button', { name: /sign out/i });
    fireEvent.click(signOutBtn);

    expect(await screen.findByText(/sign out of eventpulse\?/i)).toBeInTheDocument();
    expect(localStorage.getItem('eventpulse_jwt_token')).toBe('existing-token');

    fireEvent.click(screen.getByRole('button', { name: /confirm sign out/i }));

    expect(await screen.findByText('Login Screen')).toBeInTheDocument();
    expect(localStorage.getItem('eventpulse_jwt_token')).toBeNull();
  });
});
