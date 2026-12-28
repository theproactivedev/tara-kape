import { cleanup, screen, waitFor } from '@testing-library/react';
import { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import PaymentPage from './page';
import { createTestSession } from '@/test/fixtures';
import { renderWithSession } from '@/test/render';
import { SessionProvider, useSession } from 'next-auth/react';

vi.mock('next-auth/react', () => ({
  useSession: vi.fn(),
  SessionProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

vi.mock('@/lib/stripe/stripe-client', () => ({
  stripePromise: null,
}));

vi.mock('./StripeCheckoutForm', () => ({
  default: () => <div data-testid="stripe-checkout-form" />,
}));

vi.mock('@stripe/react-stripe-js', () => ({
  Elements: ({
    children,
    options,
  }: {
    children: ReactNode;
    options?: { clientSecret?: string };
  }) => (
    <div data-testid="stripe-elements" data-client-secret={options?.clientSecret}>
      {children}
    </div>
  ),
}));

function setSession(session: ReturnType<typeof createTestSession> | null) {
  vi.mocked(useSession).mockReturnValue({
    data: session,
    status: session ? 'authenticated' : 'unauthenticated',
  } as ReturnType<typeof useSession>);
}

function mockFetchResponse({
  ok = true,
  clientSecret,
  error,
}: {
  ok?: boolean;
  clientSecret?: string;
  error?: string;
}) {
  const fetchMock = vi.mocked(fetch);
  fetchMock.mockResolvedValue({
    ok,
    json: vi.fn().mockResolvedValue({ clientSecret, error }),
  } as unknown as Response);
  return fetchMock;
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal('fetch', vi.fn());
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('Payment page', () => {
  it('renders nothing and does not prepare a payment for an unauthenticated visitor', () => {
    setSession(null);

    const { container } = renderWithSession(<PaymentPage />);

    expect(container).toBeEmptyDOMElement();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('shows the preparation state while the payment intent is loading', () => {
    setSession(createTestSession());
    vi.mocked(fetch).mockImplementation(() => new Promise<Response>(() => {}));

    renderWithSession(<PaymentPage />);

    expect(screen.getByRole('heading', { name: 'Warming up the checkout.' })).toBeInTheDocument();
  });

  it('creates the payment intent and renders the Stripe checkout after success', async () => {
    setSession(createTestSession());
    const fetchMock = mockFetchResponse({ clientSecret: 'pi_test_secret' });

    renderWithSession(<PaymentPage />);

    expect(await screen.findByRole('heading', { name: 'Finish your order.' })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/api/create-payment-intent', {
      method: 'POST',
      signal: expect.any(AbortSignal),
    });
    expect(screen.getByTestId('stripe-elements')).toHaveAttribute(
      'data-client-secret',
      'pi_test_secret',
    );
    expect(screen.getByTestId('stripe-checkout-form')).toBeInTheDocument();
  });

  it('shows an API error returned while preparing the payment', async () => {
    setSession(createTestSession());
    mockFetchResponse({ ok: false, error: 'Stripe is temporarily unavailable.' });

    renderWithSession(<PaymentPage />);

    expect(
      await screen.findByRole('heading', {
        name: "We couldn't prepare your payment.",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('Stripe is temporarily unavailable.')).toBeInTheDocument();
  });

  it('shows the fallback error when the API omits a client secret', async () => {
    setSession(createTestSession());
    mockFetchResponse({ ok: true });

    renderWithSession(<PaymentPage />);

    expect(await screen.findByText('Unable to prepare payment.')).toBeInTheDocument();
  });

  it('shows an unexpected network error while preparing the payment', async () => {
    setSession(createTestSession());
    vi.mocked(fetch).mockRejectedValue(new Error('Network unavailable'));

    renderWithSession(<PaymentPage />);

    expect(await screen.findByText('Network unavailable')).toBeInTheDocument();
  });

  it('does not start a second payment request when the session user id is unchanged', async () => {
    const session = createTestSession();
    setSession(session);
    const fetchMock = mockFetchResponse({ clientSecret: 'pi_test_secret' });

    const view = renderWithSession(<PaymentPage />, session);
    await screen.findByRole('heading', { name: 'Finish your order.' });

    expect(fetchMock).toHaveBeenCalledTimes(1);

    view.rerender(
      <SessionProvider session={session}>
        <PaymentPage />
      </SessionProvider>,
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });
});
