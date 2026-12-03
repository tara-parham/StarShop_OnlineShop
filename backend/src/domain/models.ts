export interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  description: string;
  image: string;
  price: number;
  rating: number;
  inStock: boolean;
  newProduct: boolean;
  popularProduct: boolean;
}
type ProductFlags = "newProduct" | "popularProduct";
export type ProductInput = Omit<Product, "id" | ProductFlags> &
  Partial<Pick<Product, ProductFlags>>;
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
  saveProduct(product: Product): void;
  deleteProduct(id: string): boolean;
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
