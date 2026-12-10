import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Home from '@/app/(with-header)/page';
import { renderWithSession } from '@/test/render';
import { getAllProducts } from '@/lib/actions/getAllProducts';
import { createTestProducts } from '@/test/fixtures';

vi.mock('@/lib/actions/getAllProducts', () => ({
  getAllProducts: vi.fn(),
}));

describe('Home Page', () => {
  it('loads items from the API and displays them', async () => {
    const allProducts = createTestProducts();
    vi.mocked(getAllProducts).mockResolvedValue({
      success: true,
      products: allProducts,
    });

    renderWithSession(<Home />);

    // findBy* waits for the data to arrive and render
    expect(await screen.findByText(/Yirgacheffe/i)).toBeInTheDocument();
    expect(screen.getByText(/Huila Reserve/i)).toBeInTheDocument();
    expect(screen.getByText(/Mandheling Dusk/i)).toBeInTheDocument();
  });
});
