import { useCartStore } from '@/store/cartStore';
import { beforeEach, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { addToCart } from '@/lib/actions/addToCart';
import { createTestProducts, createTestSession } from '@/test/fixtures';
import { getCart } from '@/lib/actions/getCart';
import { renderWithSession } from '@/test/render';
import Header from '../shared/Header';
import Shop from './Shop';

vi.mock('@/lib/actions/addToCart', () => ({ addToCart: vi.fn() }));
vi.mock('@/lib/actions/getCart.ts', () => ({ getCart: vi.fn() }));

beforeEach(() => {
  useCartStore.getState().clearCart();
  vi.clearAllMocks();
});

it('updates the header item count after adding a product', async () => {
  const user = userEvent.setup();
  const session = createTestSession();
  const allProducts = createTestProducts();

  vi.mocked(addToCart).mockResolvedValue({ success: true });
  vi.mocked(getCart)
    .mockResolvedValueOnce({
      success: true,
      cart: {
        user: session.user.id,
        items: [{ product: allProducts[2], quantity: 1, priceAtAdd: allProducts[2].price }],
      },
    })
    .mockResolvedValueOnce({
      success: true,
      cart: {
        user: session.user.id,
        items: [{ product: allProducts[2], quantity: 2, priceAtAdd: allProducts[2].price }],
      },
    });

  renderWithSession(
    <>
      <Header />
      <Shop products={allProducts} userId={session.user.id} />
    </>,
    session,
  );

  expect(await screen.findByRole('link', { name: /Bag · 0/ })).toBeInTheDocument();

  const heading = screen.getByRole('heading', { name: 'Mandheling Dusk' });
  const card = heading.closest<HTMLElement>('.group');

  if (!card) {
    throw new Error('Product card is not found');
  }

  const addButton = within(card).getByRole('button', { name: /^Add to bag/ });
  await user.click(addButton);
  expect(await screen.findByRole('link', { name: /Bag · 1/ })).toBeInTheDocument();
  await user.click(addButton);
  expect(await screen.findByRole('link', { name: /Bag · 2/ })).toBeInTheDocument();
});
