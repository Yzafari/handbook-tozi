import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AuthProvider } from '../../../context/AuthContext.jsx';
import Users from '../Users.jsx';

// The provider is the real one: this test fails with the TypeError that broke
// /admin/users for as long as AuthContext did not expose hasRole.
const session = { current: null };

vi.mock('../../../utils/api.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    refreshSession: vi.fn(async () => ({ user: session.current })),
    setAccessToken: vi.fn(),
  };
});

const mockToast = { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() };
vi.mock('../../../hooks/useToast.js', () => ({ useToast: () => mockToast }));

vi.mock('../../../services/admin.service.js', () => ({
  fetchAdminUsers: vi.fn(async () => ({
    items: [
      {
        id: 2,
        fullName: 'سارا احمدی',
        email: 'sara@example.com',
        role: 'USER',
        isActive: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        lastLoginAt: '2026-01-02T00:00:00.000Z',
      },
    ],
    meta: { page: 1, limit: 10, total: 1 },
  })),
  fetchAdminUser: vi.fn(),
  updateAdminUser: vi.fn(),
}));

function renderUsers() {
  return render(
    <AuthProvider>
      <Users />
    </AuthProvider>,
  );
}

describe('admin Users page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the user list for a super admin without crashing', async () => {
    session.current = { id: 1, email: 'admin@example.com', role: 'SUPER_ADMIN' };

    renderUsers();

    expect(screen.getByRole('heading', { name: /مدیریت کاربران/ })).toBeInTheDocument();
    expect(await screen.findByText('sara@example.com')).toBeInTheDocument();
    // hasRole('SUPER_ADMIN') must be true, otherwise the role selector is hidden.
    expect(await screen.findByLabelText('تغییر نقش سارا احمدی')).toBeInTheDocument();
  });

  it('supports a roles[] payload and hides super-admin controls for a plain admin', async () => {
    session.current = {
      id: 3,
      email: 'admin2@example.com',
      role: 'ADMIN',
      roles: ['ADMIN'],
    };

    renderUsers();

    expect(screen.getByRole('heading', { name: /مدیریت کاربران/ })).toBeInTheDocument();
    expect(await screen.findByText('sara@example.com')).toBeInTheDocument();
    expect(screen.queryByLabelText('تغییر نقش سارا احمدی')).not.toBeInTheDocument();
  });
});
