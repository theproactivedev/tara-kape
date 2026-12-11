import { HydratedDocument, Schema, Types, model, models } from 'mongoose';
import './product.model';
import type { IProduct } from './product.model';

export interface ICartItem {
  product: string | Types.ObjectId | IProduct;
  quantity: number;
  priceAtAdd: number;
}

interface ICartBase<TProduct = Types.ObjectId> {
  user: string;
  items: { product: TProduct; quantity: number; priceAtAdd: number }[];
  updatedAt?: Date;
}

export type ICart = ICartBase; // unpopulated
export type ICartPopulated = ICartBase<IProduct>; // after .populate('items.product')

export type CartDocument = HydratedDocument<ICart>;

const CartItemSchema = new Schema(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      default: 1,
    },
    priceAtAdd: {
      type: Number,
      required: true, // snapshot price when added, useful for price-change detection
    },
  },
  { _id: false },
);

const CartSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    items: [CartItemSchema],
  },
  { timestamps: true },
);

const Cart = models.Cart || model('Cart', CartSchema);

export default Cart;
