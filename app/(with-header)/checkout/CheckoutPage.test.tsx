import { cleanup, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import CheckoutPage from './CheckoutPage';
import { updateUserShippingInformation } from '@/lib/actions/updateUserShippingInformation';
import { renderWithSession } from '@/test/render';
import { createTestSession } from '@/test/fixtures';
import User, { UserDocument } from '@/database/user.model';
import { useRouter } from 'next/navigation';

vi.mock('@/lib/actions/updateUserShippingInformation', () => ({
  updateUserShippingInformation: vi.fn(),
}));
vi.mock('next/navigation', () => ({ useRouter: vi.fn() }));

const mockPush = vi.fn<ReturnType<typeof useRouter>['push']>();
const mockRouter: ReturnType<typeof useRouter> = {
  back: vi.fn(),
  forward: vi.fn(),
  refresh: vi.fn(),
  push: mockPush,
  replace: vi.fn(),
  prefetch: vi.fn(),
};

const shippingInformation = {
  phoneNumber: '555-123-4567',
  address: '123 Coffee Lane',
  city: 'Portland',
  stateOrProvince: 'Oregon',
  zip: '97201',
  country: 'United States',
};

async function fillShippingForm(user: ReturnType<typeof userEvent.setup>) {
  for (const [field, value] of Object.entries(shippingInformation)) {
    await user.type(
      screen.getByLabelText(
        field === 'stateOrProvince'
          ? 'State or province'
          : field === 'phoneNumber'
            ? 'Phone number'
            : field === 'zip'
              ? 'ZIP or postal code'
              : field.charAt(0).toUpperCase() + field.slice(1),
      ),
      value,
    );
  }
}

function createTestUser(): UserDocument {
  return new User({
    name: 'Test User',
    email: 'test@example.com',
    passwordHash: 'hashed-password',
    ...shippingInformation,
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(useRouter).mockReturnValue(mockRouter);
});

afterEach(() => cleanup());

describe('Checkout page', () => {
  it('prompts unauthenticated visitors to sign in instead of showing the shipping form', () => {
    renderWithSession(<CheckoutPage user={null} />);

    expect(screen.getByRole('heading', { name: 'Sign in to continue.' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/sign-in');
    expect(screen.queryByRole('form', { name: 'shipping-details-form' })).not.toBeInTheDocument();
  });

  it('prefills the shipping form with the signed-in user information', () => {
    renderWithSession(<CheckoutPage user={createTestUser()} />, createTestSession());

    for (const [field, value] of Object.entries(shippingInformation)) {
      const label =
        field === 'stateOrProvince'
          ? 'State or province'
          : field === 'phoneNumber'
            ? 'Phone number'
            : field === 'zip'
              ? 'ZIP or postal code'
              : field.charAt(0).toUpperCase() + field.slice(1);
      expect(screen.getByLabelText(label)).toHaveValue(value);
    }
  });

  it('keeps the save button disabled until every shipping field has a non-whitespace value', async () => {
    const user = userEvent.setup();
    renderWithSession(<CheckoutPage user={null} />, createTestSession());

    const saveButton = screen.getByRole('button', { name: 'Save shipping information' });
    expect(saveButton).toBeDisabled();

    await fillShippingForm(user);
    expect(saveButton).toBeEnabled();

    const cityInput = screen.getByLabelText('City');
    await user.clear(cityInput);
    await user.type(cityInput, '   ');
    expect(saveButton).toBeDisabled();

    await user.type(cityInput, shippingInformation.city);
    expect(saveButton).toBeEnabled();
  });

  it('saves shipping information and redirects to payment on success', async () => {
    const user = userEvent.setup();
    const session = createTestSession();
    vi.mocked(updateUserShippingInformation).mockResolvedValue({
      success: true,
      user: {
        id: session.user.id,
        name: 'Test User',
        email: 'test@example.com',
        ...shippingInformation,
      },
    });

    renderWithSession(<CheckoutPage user={null} />, session);
    await fillShippingForm(user);
    await user.click(screen.getByRole('button', { name: 'Save shipping information' }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/payment');
    });
    expect(updateUserShippingInformation).toHaveBeenCalledWith(
      session.user.id,
      shippingInformation,
    );
  });

  it('displays the action error and does not redirect when saving fails', async () => {
    const user = userEvent.setup();
    vi.mocked(updateUserShippingInformation).mockResolvedValue({
      success: false,
      error: 'Unable to save shipping information.',
    });

    renderWithSession(<CheckoutPage user={null} />, createTestSession());
    await fillShippingForm(user);
    await user.click(screen.getByRole('button', { name: 'Save shipping information' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to save shipping information.');
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('displays a thrown error and re-enables the save button', async () => {
    const user = userEvent.setup();
    vi.mocked(updateUserShippingInformation).mockRejectedValue(new Error('Network error'));

    renderWithSession(<CheckoutPage user={null} />, createTestSession());
    await fillShippingForm(user);
    await user.click(screen.getByRole('button', { name: 'Save shipping information' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Network error');
    expect(screen.getByRole('button', { name: 'Save shipping information' })).toBeEnabled();
    expect(mockPush).not.toHaveBeenCalled();
  });
});
