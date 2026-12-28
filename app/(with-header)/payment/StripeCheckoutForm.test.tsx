import { cleanup, render, screen } from '@testing-library/react';
import { useElements, useStripe } from '@stripe/react-stripe-js';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import StripeCheckoutForm from './StripeCheckoutForm';

vi.mock('@stripe/react-stripe-js', () => ({
  PaymentElement: () => null,
  useElements: vi.fn(),
  useStripe: vi.fn(),
}));

describe('Stripe checkout form', () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(useStripe).mockReturnValue({} as NonNullable<ReturnType<typeof useStripe>>);
    vi.mocked(useElements).mockReturnValue({} as NonNullable<ReturnType<typeof useElements>>);
  });

  it('initially enables payment when Stripe is available without showing an error', () => {
    render(<StripeCheckoutForm />);

    expect(screen.getByRole('button', { name: 'Complete payment' })).toBeEnabled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('disables payment when Stripe is unavailable', () => {
    vi.mocked(useStripe).mockReturnValue(null);

    render(<StripeCheckoutForm />);

    expect(screen.getByRole('button', { name: 'Complete payment' })).toBeDisabled();
  });

  it('does not confirm payment when Elements is unavailable', async () => {
    const user = userEvent.setup();
    const confirmPayment = vi.fn();
    vi.mocked(useStripe).mockReturnValue({
      confirmPayment,
    } as unknown as NonNullable<ReturnType<typeof useStripe>>);
    vi.mocked(useElements).mockReturnValue(null);

    render(<StripeCheckoutForm />);

    await user.click(screen.getByRole('button', { name: 'Complete payment' }));

    expect(confirmPayment).not.toHaveBeenCalled();
  });

  it('calls confirmPayment once when user clicks the Complete payment button', async () => {
    const user = userEvent.setup();

    const confirmPayment = vi.fn().mockResolvedValue({ error: undefined });
    vi.mocked(useStripe).mockReturnValue({
      confirmPayment,
    } as unknown as NonNullable<ReturnType<typeof useStripe>>);

    const elements = {} as unknown as NonNullable<ReturnType<typeof useElements>>;
    vi.mocked(useElements).mockReturnValue(elements);

    render(<StripeCheckoutForm />);

    await user.click(screen.getByRole('button', { name: 'Complete payment' }));

    expect(confirmPayment).toHaveBeenCalledWith({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/payment/success`,
      },
    });
  });

  it('shows Stripe errors and re-enables payment', async () => {
    const user = userEvent.setup();
    const confirmPayment = vi.fn().mockResolvedValue({
      error: { message: 'Your card was declined.' },
    });
    vi.mocked(useStripe).mockReturnValue({
      confirmPayment,
    } as unknown as NonNullable<ReturnType<typeof useStripe>>);

    render(<StripeCheckoutForm />);

    await user.click(screen.getByRole('button', { name: 'Complete payment' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Your card was declined.');
    expect(screen.getByRole('button', { name: 'Complete payment' })).toBeEnabled();
  });

  it('shows a fallback message when a Stripe error has no message', async () => {
    const user = userEvent.setup();
    const confirmPayment = vi.fn().mockResolvedValue({ error: {} });
    vi.mocked(useStripe).mockReturnValue({
      confirmPayment,
    } as unknown as NonNullable<ReturnType<typeof useStripe>>);

    render(<StripeCheckoutForm />);

    await user.click(screen.getByRole('button', { name: 'Complete payment' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Payment failed');
    expect(screen.getByRole('button', { name: 'Complete payment' })).toBeEnabled();
  });

  it('keeps processing after a successful result without showing an error', async () => {
    const user = userEvent.setup();
    const confirmPayment = vi.fn().mockResolvedValue({ error: undefined });
    vi.mocked(useStripe).mockReturnValue({
      confirmPayment,
    } as unknown as NonNullable<ReturnType<typeof useStripe>>);

    render(<StripeCheckoutForm />);

    await user.click(screen.getByRole('button', { name: 'Complete payment' }));

    expect(
      await screen.findByRole('button', { name: 'Processing your payment...' }),
    ).toBeDisabled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('clears the previous error while a retry is processing', async () => {
    const user = userEvent.setup();
    let resolveRetry: (result: { error: undefined }) => void = () => {};
    const retryResult = new Promise<{ error: undefined }>((resolve) => {
      resolveRetry = resolve;
    });
    const confirmPayment = vi
      .fn()
      .mockResolvedValueOnce({ error: { message: 'Your card was declined.' } })
      .mockReturnValueOnce(retryResult);
    vi.mocked(useStripe).mockReturnValue({
      confirmPayment,
    } as unknown as NonNullable<ReturnType<typeof useStripe>>);

    render(<StripeCheckoutForm />);

    await user.click(screen.getByRole('button', { name: 'Complete payment' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Your card was declined.');

    await user.click(screen.getByRole('button', { name: 'Complete payment' }));

    expect(
      await screen.findByRole('button', { name: 'Processing your payment...' }),
    ).toBeDisabled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(confirmPayment).toHaveBeenCalledTimes(2);

    resolveRetry({ error: undefined });
    await retryResult;
  });

  it('shows a disabled processing button while payment confirmation is pending', async () => {
    const user = userEvent.setup();
    let resolveConfirmPayment: (result: { error: undefined }) => void = () => {};
    const confirmPaymentResult = new Promise<{ error: undefined }>((resolve) => {
      resolveConfirmPayment = resolve;
    });
    const confirmPayment = vi.fn().mockReturnValue(confirmPaymentResult);
    vi.mocked(useStripe).mockReturnValue({
      confirmPayment,
    } as unknown as NonNullable<ReturnType<typeof useStripe>>);

    render(<StripeCheckoutForm />);

    const paymentButton = screen.getByRole('button', { name: 'Complete payment' });
    await user.click(paymentButton);

    const processingButton = screen.getByRole('button', {
      name: 'Processing your payment...',
    });
    expect(processingButton).toBeDisabled();

    await user.click(processingButton);
    expect(confirmPayment).toHaveBeenCalledTimes(1);

    resolveConfirmPayment({ error: undefined });
    await confirmPaymentResult;
  });
});
