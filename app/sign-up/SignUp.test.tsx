import { registerUser } from '@/lib/actions/registerUser';
import { signIn } from 'next-auth/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SignUpForm from './page';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('@/lib/actions/registerUser.ts', () => ({ registerUser: vi.fn() }));
vi.mock('next-auth/react', () => ({ signIn: vi.fn() }));

beforeEach(() => vi.resetAllMocks());

// cleanup from react testing library cleans up react's renders
afterEach(() => cleanup());

describe('Testing Sign Up field and submit form', () => {
  it('submit button starts disabled then enabled after required fields are filled', async () => {
    const user = userEvent.setup();

    render(<SignUpForm />);

    const submitBtn = screen.getByRole('button', { name: 'Create account' });
    expect(submitBtn).toBeDisabled();

    await user.type(screen.getByLabelText('Name'), 'John Doe');
    await user.type(screen.getByLabelText('Email address'), 'johndoe@local.com');
    await user.type(screen.getByLabelText('Password'), 'Aa123456');
    await user.type(screen.getByLabelText('Confirm password'), 'Aa123456');

    expect(submitBtn).toBeEnabled();
  });

  it('submit button stays disabled then enabled and shows an error after mismatching password values', async () => {
    const user = userEvent.setup();

    render(<SignUpForm />);

    const submitBtn = screen.getByRole('button', { name: 'Create account' });
    expect(submitBtn).toBeDisabled();

    await user.type(screen.getByLabelText('Name'), 'John Doe');
    await user.type(screen.getByLabelText('Email address'), 'johndoe@local.com');
    await user.type(screen.getByLabelText('Password'), 'Aa123456');
    await user.type(screen.getByLabelText('Confirm password'), 'Aa1234567');

    expect(submitBtn).toBeEnabled();
    await user.click(submitBtn);
    expect(await screen.findByText('Passwords do not match')).toBeInTheDocument();

    expect(registerUser).not.toHaveBeenCalled();
    expect(signIn).not.toHaveBeenCalled();
  });

  const fields = [
    { label: 'Name', value: 'John Doe' },
    { label: 'Email address', value: 'johndoe@local.com' },
    { label: 'Password', value: 'Aa123456' },
    { label: 'Confirm password', value: 'Aa123456' },
  ];

  it.each(fields)(
    'keeps submit button disabled when $label is empty',
    async ({ label: missingLabel }) => {
      const user = userEvent.setup();
      render(<SignUpForm />);

      for (const field of fields) {
        if (field.label !== missingLabel) {
          await user.type(screen.getByLabelText(field.label), field.value);
        }
      }

      expect(screen.getByRole('button', { name: 'Create account' })).toBeDisabled();
    },
  );

  it('Error message shows up after submitting the form with invalid email', async () => {
    const user = userEvent.setup();

    render(<SignUpForm />);

    const submitBtn = screen.getByRole('button', { name: 'Create account' });
    expect(submitBtn).toBeDisabled();

    await user.type(screen.getByLabelText('Name'), 'John Doe');
    await user.type(screen.getByLabelText('Email address'), 'johndoe@localcom');
    await user.type(screen.getByLabelText('Password'), 'Aa123456');
    await user.type(screen.getByLabelText('Confirm password'), 'Aa123456');

    await user.click(submitBtn);
    expect(await screen.findByText('Invalid email address')).toBeInTheDocument();
    expect(registerUser).not.toHaveBeenCalled();
    expect(signIn).not.toHaveBeenCalled();
  });

  it('registerUser & signIn is called after submitting with correct values', async () => {
    const user = userEvent.setup();

    vi.mocked(registerUser).mockResolvedValue({
      success: true,
      user: { id: 'user-1', name: 'John Doe', email: 'johndoe@local.com' },
    });
    vi.mocked(signIn).mockResolvedValue({
      error: null,
      status: 200,
      ok: true,
      url: null,
    });

    render(<SignUpForm />);

    const submitBtn = screen.getByRole('button', { name: 'Create account' });
    expect(submitBtn).toBeDisabled();

    await user.type(screen.getByLabelText('Name'), 'John Doe');
    await user.type(screen.getByLabelText('Email address'), 'johndoe@local.com');
    await user.type(screen.getByLabelText('Password'), 'Aa123456');
    await user.type(screen.getByLabelText('Confirm password'), 'Aa123456');

    await user.click(submitBtn);

    await waitFor(() => {
      expect(registerUser).toHaveBeenCalledWith({
        name: 'John Doe',
        email: 'johndoe@local.com',
        password: 'Aa123456',
      });

      expect(signIn).toHaveBeenCalledWith('credentials', {
        email: 'johndoe@local.com',
        password: 'Aa123456',
        redirect: false,
      });
    });

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Account created. Welcome to Tara Kape.',
    );

    expect(screen.getByLabelText('Name'), '');
    expect(screen.getByLabelText('Email address'), '');
    expect(screen.getByLabelText('Password'), '');
    expect(screen.getByLabelText('Confirm password'), '');
  });

  it('registerUser failed after submitting with correct values', async () => {
    const user = userEvent.setup();

    vi.mocked(registerUser).mockResolvedValue({
      success: false,
      error: 'Email already in use',
    });

    render(<SignUpForm />);

    const submitBtn = screen.getByRole('button', { name: 'Create account' });

    await user.type(screen.getByLabelText('Name'), 'John Doe');
    await user.type(screen.getByLabelText('Email address'), 'johndoe@local.com');
    await user.type(screen.getByLabelText('Password'), 'Aa123456');
    await user.type(screen.getByLabelText('Confirm password'), 'Aa123456');

    await user.click(submitBtn);

    expect(await screen.findByRole('alert')).toHaveTextContent('Email already in use');
    expect(signIn).not.toHaveBeenCalled();
  });

  it('registerUser caught an error after submitting with correct values', async () => {
    const user = userEvent.setup();

    vi.mocked(registerUser).mockRejectedValue(new Error('Network Error'));

    render(<SignUpForm />);

    const submitBtn = screen.getByRole('button', { name: 'Create account' });

    await user.type(screen.getByLabelText('Name'), 'John Doe');
    await user.type(screen.getByLabelText('Email address'), 'johndoe@local.com');
    await user.type(screen.getByLabelText('Password'), 'Aa123456');
    await user.type(screen.getByLabelText('Confirm password'), 'Aa123456');

    await user.click(submitBtn);

    expect(await screen.findByRole('alert')).toHaveTextContent('Network Error');
    expect(signIn).not.toHaveBeenCalled();
  });

  it('signIn failed after submitting with correct values', async () => {
    const user = userEvent.setup();

    vi.mocked(registerUser).mockResolvedValue({
      success: true,
      user: { id: 'user-1', name: 'John Doe', email: 'johndoe@local.com' },
    });
    vi.mocked(signIn).mockResolvedValue({
      error: 'CredentialsSignin',
      status: 401,
      ok: false,
      url: null,
    });

    render(<SignUpForm />);

    const submitBtn = screen.getByRole('button', { name: 'Create account' });

    await user.type(screen.getByLabelText('Name'), 'John Doe');
    await user.type(screen.getByLabelText('Email address'), 'johndoe@local.com');
    await user.type(screen.getByLabelText('Password'), 'Aa123456');
    await user.type(screen.getByLabelText('Confirm password'), 'Aa123456');

    await user.click(submitBtn);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Your account was created, but sign in failed',
    );
  });

  it('registerUser receives trimmed name and lowercase, trimmed email', async () => {
    const user = userEvent.setup();

    vi.mocked(registerUser).mockResolvedValue({
      success: true,
      user: { id: 'user-1', name: 'John Doe', email: 'johndoe@local.com' },
    });
    vi.mocked(signIn).mockResolvedValue({
      error: 'CredentialsSignin',
      status: 401,
      ok: false,
      url: null,
    });

    render(<SignUpForm />);

    const submitBtn = screen.getByRole('button', { name: 'Create account' });

    await user.type(screen.getByLabelText('Name'), ' John Doe ');
    await user.type(screen.getByLabelText('Email address'), ' johnDOE@local.com ');
    await user.type(screen.getByLabelText('Password'), 'Aa123456');
    await user.type(screen.getByLabelText('Confirm password'), 'Aa123456');

    await user.click(submitBtn);

    expect(registerUser).toHaveBeenCalledWith({
      name: 'John Doe',
      email: 'johndoe@local.com',
      password: 'Aa123456',
    });
  });

  it('form shows submitting state while registration is pending', async () => {
    const user = userEvent.setup();

    let finishRegistration:
      ((result: Awaited<ReturnType<typeof registerUser>>) => void) | undefined;

    vi.mocked(registerUser).mockImplementation(
      () =>
        new Promise((resolve) => {
          finishRegistration = resolve;
        }),
    );

    render(<SignUpForm />);

    const submitBtn = screen.getByRole('button', { name: 'Create account' });

    await user.type(screen.getByLabelText('Name'), 'John Doe');
    await user.type(screen.getByLabelText('Email address'), 'johnDOE@local.com');
    await user.type(screen.getByLabelText('Password'), 'Aa123456');
    await user.type(screen.getByLabelText('Confirm password'), 'Aa123456');

    await user.click(submitBtn);

    expect(screen.getByRole('button', { name: 'Creating account...' })).toBeDisabled();

    if (!finishRegistration) {
      throw new Error('registerUser was not created');
    }

    finishRegistration({ success: false, error: 'Test failure' });
    expect(await screen.findByRole('alert')).toHaveTextContent('Test failure');
    expect(submitBtn).toBeEnabled();
  });
});
