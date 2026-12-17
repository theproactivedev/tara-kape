import { signIn } from 'next-auth/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SignInForm from './SignInForm';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useSearchParams } from 'next/navigation';

vi.mock('next-auth/react', () => ({ signIn: vi.fn() }));
vi.mock('next/navigation', () => ({ useSearchParams: vi.fn() }));

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(useSearchParams).mockReturnValue(
    new URLSearchParams() as NonNullable<ReturnType<typeof useSearchParams>>,
  );
});

afterEach(() => cleanup());

describe('Testing Sign In Form', () => {
  it('submit button is disabled then enables & sign in form succeeds w/ correct values', async () => {
    const user = userEvent.setup();
    vi.mocked(signIn).mockResolvedValue({
      error: null,
      status: 200,
      ok: true,
      url: null,
    });

    render(<SignInForm />);

    const submitButton = screen.getByRole('button', { name: 'Sign In' });
    expect(submitButton).toBeDisabled();

    await user.type(screen.getByLabelText('Email address'), 'johndoe@local.com');

    expect(submitButton).toBeDisabled();

    await user.type(screen.getByLabelText('Password'), 'Aa123456');

    expect(submitButton).toBeEnabled();

    await user.click(submitButton);
    expect(signIn).toHaveBeenCalledWith('credentials', {
      email: 'johndoe@local.com',
      password: 'Aa123456',
      redirect: false,
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Welcome back to Tara Kape.');
  });

  it('sign in form succeeds with trimmed, valid email and correct password', async () => {
    const user = userEvent.setup();
    vi.mocked(signIn).mockResolvedValue({
      error: null,
      status: 200,
      ok: true,
      url: null,
    });

    render(<SignInForm />);

    const submitButton = screen.getByRole('button', { name: 'Sign In' });

    await user.type(screen.getByLabelText('Email address'), ' JOHNDOE@LOCAL.COM ');
    await user.type(screen.getByLabelText('Password'), 'Aa123456');
    await user.click(submitButton);
    expect(signIn).toHaveBeenCalledWith('credentials', {
      email: 'johndoe@local.com',
      password: 'Aa123456',
      redirect: false,
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Welcome back to Tara Kape.');
  });

  it('sign in is not called after submitting password with less than 8 chars', async () => {
    const user = userEvent.setup();

    render(<SignInForm />);

    const submitButton = screen.getByRole('button', { name: 'Sign In' });
    const passwordField = screen.getByLabelText<HTMLInputElement>('Password');

    await user.type(screen.getByLabelText('Email address'), 'johndoe@local.com');
    await user.type(passwordField, 'Aa12345');

    expect(passwordField).toHaveValue('Aa12345');
    expect(passwordField).toHaveProperty('minLength', 8);

    await user.click(submitButton);
    expect(signIn).not.toHaveBeenCalled();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Password must be at least 8 characters',
    );
  });

  it('sign in is not called after submitting invalid email', async () => {
    const user = userEvent.setup();

    render(<SignInForm />);

    const submitButton = screen.getByRole('button', { name: 'Sign In' });
    await user.type(screen.getByLabelText('Email address'), 'johndoelocal.com');
    await user.type(screen.getByLabelText('Password'), 'Aa123456');
    await user.click(submitButton);
    expect(signIn).not.toHaveBeenCalled();
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email address');
  });

  it('shows an error when signIn returns an error', async () => {
    const user = userEvent.setup();
    vi.mocked(signIn).mockResolvedValue({
      error: 'CredentialsSignin',
      status: 401,
      ok: false,
      url: null,
    });

    render(<SignInForm />);

    const submitButton = screen.getByRole('button', { name: 'Sign In' });

    await user.type(screen.getByLabelText('Email address'), 'johndoe@local.com');
    await user.type(screen.getByLabelText('Password'), 'Aa123456');
    await user.click(submitButton);
    expect(signIn).toHaveBeenCalledWith('credentials', {
      email: 'johndoe@local.com',
      password: 'Aa123456',
      redirect: false,
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('Sign in failed');
  });
});
