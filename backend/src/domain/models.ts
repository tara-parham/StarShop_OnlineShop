export interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  description: string;
  image: string;
  price: number;
  rating: number;
  ratingCount: number;
  inStock: boolean;
  newProduct: boolean;
  popularProduct: boolean;
}
type ProductFlags = "newProduct" | "popularProduct";
export type ProductRecord = Omit<Product, "rating" | "ratingCount">;
export type ProductInput = Omit<ProductRecord, "id" | ProductFlags> &
  Partial<Pick<ProductRecord, ProductFlags>>;
export type CommentReaction = "like" | "dislike";
export interface CommentRecord {
  id: string;
  parentId: string | null;
  authorName: string;
  body: string;
  createdAt: string;
}
export interface ProductComment extends CommentRecord {
  likes: number;
  dislikes: number;
  myReaction: CommentReaction | null;
}
export interface CommentHistoryEntry extends Pick<CommentRecord, "id" | "body" | "createdAt"> {
  productId: string;
  productName: string;
}
export interface ManagedComment extends CommentHistoryEntry {
  authorName: string;
}
export interface Settings {
  storeName: string;
  heroTitle: string;
  heroDescription: string;
  announcement: string;
  contactEmail: string;
}
export interface User {
  id: string;
  email: string;
  name: string;
  address: string;
  city: string;
  zipcode: string;
  role: "customer" | "admin";
}
export type UserInfo = Pick<User, "name" | "email" | "address" | "city" | "zipcode">;
export interface OrderItem {
  productId: string;
  name: string;
  image: string;
  price: number;
  quantity: number;
}
export interface Order {
  id: string;
  userId: string;
  createdAt: string;
  status: "placed";
  shipping: UserInfo;
  items: OrderItem[];
  total: number;
}
export interface Account extends User {
  passwordHash: string;
}
export interface ShopRepository {
  products(): Product[];
  product(id: string): Product | undefined;
  saveProduct(product: ProductRecord): void;
  deleteProduct(id: string): boolean;
  rating(productId: string, visitorId: string): number | null;
  saveRating(productId: string, visitorId: string, rating: number): void;
  comments(productId: string, visitorId: string): ProductComment[];
  comment(productId: string, commentId: string, visitorId: string): ProductComment | undefined;
  commentExists(productId: string, commentId: string): boolean;
  saveComment(productId: string, comment: CommentRecord, authorUserId: string | null): void;
  deleteComment(productId: string, commentId: string): string[];
  commentHistory(userId: string): CommentHistoryEntry[];
  allComments(): ManagedComment[];
  saveCommentReaction(commentId: string, visitorId: string, reaction: CommentReaction | null): void;
  favorites(userId: string): Product[];
  addFavorite(userId: string, productId: string): void;
  removeFavorite(userId: string, productId: string): void;
  settings(): Settings;
  saveSettings(settings: Settings): void;
  account(email: string): Account | undefined;
  saveAccount(account: Account): void;
  updateUser(userId: string, info: UserInfo): void;
  updatePassword(userId: string, passwordHash: string): void;
  orders(userId: string): Order[];
  order(userId: string, orderId: string): Order | undefined;
  saveOrder(order: Order): void;
  saveSession(tokenHash: string, userId: string, expires: number): void;
  session(tokenHash: string): User | undefined;
  deleteSession(tokenHash: string): void;
}
