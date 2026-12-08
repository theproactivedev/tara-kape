import { render } from '@testing-library/react';
import { Session } from 'next-auth';
import { SessionProvider } from 'next-auth/react';

export function renderWithSession(ui: React.ReactElement, session: Session | null = null) {
  return render(<SessionProvider session={session}>{ui}</SessionProvider>);
}
