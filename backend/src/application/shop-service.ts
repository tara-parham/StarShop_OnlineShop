import { randomUUID } from "node:crypto";
import type {
  CommentReaction,
  ProductInput,
  Settings,
  ShopRepository,
} from "../domain/models.js";
export class AppError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export class ShopService {
  constructor(private repository: ShopRepository) {}
  products() {
    return this.repository.products();
  }
  product(id: string) {
    const product = this.repository.product(id);
    if (!product) throw new AppError(404, "Product not found.");
    return product;
  }
  saveProduct(input: ProductInput, id?: string) {
    const existing = id ? this.product(id) : undefined;
    const product = {
      ...input,
      id: id ?? randomUUID(),
      newProduct: input.newProduct ?? existing?.newProduct ?? false,
      popularProduct: input.popularProduct ?? existing?.popularProduct ?? false,
    };
    this.repository.saveProduct(product);
    return this.product(product.id);
  }
  deleteProduct(id: string) {
    if (!this.repository.deleteProduct(id))
      throw new AppError(404, "Product not found.");
  }
  feedback(productId: string, visitorId: string) {
    this.product(productId);
    return {
      myRating: this.repository.rating(productId, visitorId),
      comments: this.repository.comments(productId, visitorId),
    };
  }
  rateProduct(productId: string, visitorId: string, rating: number) {
    this.product(productId);
    this.repository.saveRating(productId, visitorId, rating);
    return this.product(productId);
  }
  postComment(productId: string, author: { name: string; userId: string | null }, body: string, parentId: string | null) {
    this.product(productId);
    if (parentId) this.requireComment(productId, parentId);
    const comment = { id: randomUUID(), parentId, authorName: author.name, body, createdAt: new Date().toISOString() };
    this.repository.saveComment(productId, comment, author.userId);
    return { ...comment, likes: 0, dislikes: 0, myReaction: null };
  }
  commentHistory(userId: string) {
    return this.repository.commentHistory(userId);
  }
  allComments() {
    return this.repository.allComments();
  }
  deleteComment(productId: string, commentId: string) {
    const deletedIds = this.repository.deleteComment(productId, commentId);
    if (!deletedIds.length) throw new AppError(404, "Comment not found.");
    return { deletedIds };
  }
  reactToComment(productId: string, commentId: string, visitorId: string, reaction: CommentReaction | null) {
    this.requireComment(productId, commentId);
    this.repository.saveCommentReaction(commentId, visitorId, reaction);
    return this.repository.comment(productId, commentId, visitorId);
  }
  private requireComment(productId: string, commentId: string) {
    if (!this.repository.commentExists(productId, commentId))
      throw new AppError(404, "Comment not found.");
  }
  settings() {
    return this.repository.settings();
  }
  favorites(userId: string) {
    return this.repository.favorites(userId);
  }
  addFavorite(userId: string, productId: string) {
    this.product(productId);
    this.repository.addFavorite(userId, productId);
  }
  removeFavorite(userId: string, productId: string) {
    this.repository.removeFavorite(userId, productId);
  }
  saveSettings(settings: Settings) {
    this.repository.saveSettings(settings);
    return settings;
  }
}
