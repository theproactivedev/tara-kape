import { renderWithSession } from '@/test/render';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CartPage from './page';
import { createTestProducts, createTestSession } from '@/test/fixtures';
import { useCartStore } from '@/store/cartStore';
import { getCart } from '@/lib/actions/getCart';
import userEvent from '@testing-library/user-event';
import { updateCartItemQuantity } from '@/lib/actions/updateCartItemQuantity';
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import { afterEach } from 'vitest';
import Header from '@/components/shared/Header';

vi.mock('@/lib/actions/getCart', () => ({ getCart: vi.fn() }));
vi.mock('@/lib/actions/updateCartItemQuantity', () => ({ updateCartItemQuantity: vi.fn() }));

beforeEach(() => {
  useCartStore.getState().clearCart();
  vi.resetAllMocks();
});

afterEach(() => cleanup());

describe('Cart page', () => {
  it('shows empty message after the fetched cart becomes empty', async () => {
    const session = createTestSession();
    const allProducts = createTestProducts();

    useCartStore.setState({
      cart: {
        user: session.user.id,
        items: [
          {
            product: allProducts[0],
            quantity: 1,
            priceAtAdd: allProducts[0].price,
          },
        ],
      },
    });

    let resolveGetCart!: (value: Awaited<ReturnType<typeof getCart>>) => void;
    vi.mocked(getCart).mockImplementation(() => {
      return new Promise((resolve) => {
        resolveGetCart = resolve;
      });
    });

    renderWithSession(<CartPage />, session);

    expect(screen.getByRole('heading', { name: allProducts[0].name })).toBeInTheDocument();
    expect(getCart).toHaveBeenCalledWith(session.user.id);

    resolveGetCart({
      success: true,
      cart: {
        user: session.user.id,
        items: [],
      },
    });

    expect(await screen.findByText('Your cart is empty.')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: allProducts[0].name })).not.toBeInTheDocument();
  });

  it('clicking + increases item quantity by 1 in the cart item and in the header', async () => {
    const user = userEvent.setup();
    const session = createTestSession();
    const allProducts = createTestProducts();

    vi.mocked(getCart)
      .mockResolvedValueOnce({
        success: true,
        cart: {
          user: session.user.id,
          items: [{ product: allProducts[0], quantity: 1, priceAtAdd: allProducts[0].price }],
        },
      })
      .mockResolvedValueOnce({
        success: true,
        cart: {
          user: session.user.id,
          items: [{ product: allProducts[0], quantity: 2, priceAtAdd: allProducts[0].price }],
        },
      });
    vi.mocked(updateCartItemQuantity).mockResolvedValue({ success: true });

    renderWithSession(
      <>
        <Header />
        <CartPage />
      </>,
      session,
    );

    expect(await screen.findByRole('link', { name: /Bag · 1/ })).toBeInTheDocument();

    const productHeading = await screen.findByRole('heading', { name: allProducts[0].name });
    const itemDetails = productHeading.closest<HTMLElement>('.item-details');
    if (!itemDetails) {
      throw new Error('Item container is not found.');
    }
    const addButton = within(itemDetails).getByRole('button', { name: 'Increase quantity' });
    const quantityInput = within(itemDetails).getByLabelText('Quantity');

    await user.click(addButton);
    expect(updateCartItemQuantity).toHaveBeenCalledWith(session.user.id, allProducts[0].id, 1);
    await waitFor(() => {
      expect(quantityInput).toHaveValue('2');
      expect(screen.getByRole('link', { name: /Bag · 2/ })).toBeInTheDocument();
    });
  });

  it('clicking - decreases item quantity by 1 in the cart item and in the header', async () => {
    const user = userEvent.setup();
    const session = createTestSession();
    const allProducts = createTestProducts();

    vi.mocked(getCart)
      .mockResolvedValueOnce({
        success: true,
        cart: {
          user: session.user.id,
          items: [{ product: allProducts[0], quantity: 2, priceAtAdd: allProducts[0].price }],
        },
      })
      .mockResolvedValueOnce({
        success: true,
        cart: {
          user: session.user.id,
          items: [{ product: allProducts[0], quantity: 1, priceAtAdd: allProducts[0].price }],
        },
      });
    vi.mocked(updateCartItemQuantity).mockResolvedValue({ success: true });

    renderWithSession(
      <>
        <Header />
        <CartPage />
      </>,
      session,
    );

    expect(await screen.findByRole('link', { name: /Bag · 2/ })).toBeInTheDocument();

    const productHeading = await screen.findByRole('heading', { name: allProducts[0].name });
    const itemDetails = productHeading.closest<HTMLElement>('.item-details');
    if (!itemDetails) {
      throw new Error('Item container is not found.');
    }
    const addButton = within(itemDetails).getByRole('button', { name: 'Decrease quantity' });
    const quantityInput = within(itemDetails).getByLabelText('Quantity');

    await user.click(addButton);
    expect(updateCartItemQuantity).toHaveBeenCalledWith(session.user.id, allProducts[0].id, -1);
    await waitFor(() => {
      expect(quantityInput).toHaveValue('1');
      expect(screen.getByRole('link', { name: /Bag · 1/ })).toBeInTheDocument();
    });
  });

  it('shows the correct subtotal', async () => {
    // const user = userEvent.setup();
    const session = createTestSession();
    const allProducts = createTestProducts();

    vi.mocked(getCart).mockResolvedValueOnce({
      success: true,
      cart: {
        user: session.user.id,
        items: [
          { product: allProducts[0], quantity: 1, priceAtAdd: allProducts[0].price },
          { product: allProducts[1], quantity: 2, priceAtAdd: allProducts[1].price },
          { product: allProducts[2], quantity: 3, priceAtAdd: allProducts[2].price },
        ],
      },
    });

    renderWithSession(<CartPage />, session);

    // 1st product
    const firstProductHeading = await screen.findByRole('heading', { name: allProducts[0].name });
    const firstItemDetails = firstProductHeading.closest<HTMLElement>('.item-details');
    if (!firstItemDetails) {
      throw new Error('First item container is not found.');
    }
    const firstQuantityInput = within(firstItemDetails).getByLabelText('Quantity');
    expect(firstQuantityInput).toHaveValue('1');

    // 2nd product
    const secondProductHeading = await screen.findByRole('heading', { name: allProducts[1].name });
    const secondItemDetails = secondProductHeading.closest<HTMLElement>('.item-details');
    if (!secondItemDetails) {
      throw new Error('First item container is  not found.');
    }
    const secondQuantityInput = within(secondItemDetails).getByLabelText('Quantity');
    expect(secondQuantityInput).toHaveValue('2');

    // 3rd product
    const thirdProductHeading = await screen.findByRole('heading', { name: allProducts[2].name });
    const thirdItemDetails = thirdProductHeading.closest<HTMLElement>('.item-details');
    if (!thirdItemDetails) {
      throw new Error('First item container is not found.');
    }
    const thirdQuantityInput = within(thirdItemDetails).getByLabelText('Quantity');
    expect(thirdQuantityInput).toHaveValue('3');

    const cartSummary = within(screen.getByRole('complementary'));
    const subtotalRow = cartSummary.getByText('Subtotal').parentElement;
    const expectedFormattedSubtotal =
      allProducts[0].price * 1 + allProducts[1].price * 2 + allProducts[2].price * 3;
    expect(subtotalRow).toHaveTextContent(expectedFormattedSubtotal.toString());
  });
});
