import { IProduct } from '@/database/product.model';
import { Session } from 'next-auth';

export function createTestSession(userId = 'user-1'): Session {
  return {
    user: { id: userId, name: 'Test User', email: 'test@example.com' },
    expires: '2099-01-01',
  };
}

export function createTestProducts(): IProduct[] {
  return [
    {
      name: 'Yirgacheffe Morning',
      quantity: 20,
      image:
        'https://res.cloudinary.com/yxrgdhpq/image/upload/v1787977647/tara_kape_products/vtomwn39nwpg80edwi0j.avif',
      price: 21,
      origin: 'Ethiopia · Gedeo Zone',
      process: 'Washed',
      roast: 1,
      notes: ['Bergamot', 'Peach', 'Black Tea'],
      id: '6a925faf470985d82b4685c7',
    },
    {
      name: 'Huila Reserve',
      quantity: 20,
      image:
        'https://res.cloudinary.com/yxrgdhpq/image/upload/v1787977789/tara_kape_products/dppdvbeo6fqhlgpmgvls.webp',
      price: 19,
      origin: 'Colombia · Huila',
      process: 'Honey',
      roast: 2,
      notes: ['Brown Sugar', 'Red Apple', 'Almond'],
      id: '6a92603e470985d82b4685c8',
    },
    {
      name: 'Mandheling Dusk',
      quantity: 20,
      image:
        'https://res.cloudinary.com/yxrgdhpq/image/upload/v1787977831/tara_kape_products/s4ememdzwgb5uhbgpek7.webp',
      price: 20,
      origin: 'Sumatra · Aceh',
      process: 'Wet-Hulled',
      roast: 3,
      notes: ['Cedar', 'Dark Cocoa', 'Clove'],
      id: '6a926068470985d82b4685c9',
    },
  ];
}
