import { randomUUID } from "node:crypto";
import type { Order, ShopRepository, UserInfo } from "../domain/models.js";
import { AppError } from "./shop-service.js";

export class OrderService {
  constructor(private repository: ShopRepository) {}

  place(userId: string, shipping: UserInfo, input: { productId: string; quantity: number }[]) {
    const items = input.map(({ productId, quantity }) => {
      const product = this.repository.product(productId);
      if (!product) throw new AppError(404, "A product in your cart is no longer available.");
      if (!product.inStock) throw new AppError(409, `${product.name} is out of stock.`);
      return { productId, quantity, name: product.name, image: product.image, price: product.price };
    });
    const totalCents = items.reduce((total, item) => total + Math.round(item.price * 100) * item.quantity, 0);
    const order: Order = {
      id: randomUUID(), userId, shipping, items,
      total: totalCents / 100,
      createdAt: new Date().toISOString(),
      status: "placed",
    };
    this.repository.saveOrder(order);
    return order;
  }
}
