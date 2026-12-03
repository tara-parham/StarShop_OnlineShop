import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import type {
  Account,
  Product,
  Settings,
  ShopRepository,
  User,
  UserInfo,
  Order,
} from "../domain/models.js";
import { defaultSettings, seedProducts } from "./seed.js";

type ProductRow = Omit<Product, "inStock" | "newProduct" | "popularProduct"> & {
  inStock: number;
  newProduct: number;
  popularProduct: number;
};

function readProduct(row: ProductRow): Product {
  return {
    ...row,
    inStock: Boolean(row.inStock),
    newProduct: Boolean(row.newProduct),
    popularProduct: Boolean(row.popularProduct),
  };
}

export class SqliteRepository implements ShopRepository {
  readonly db: Database.Database;
  constructor(path: string) {
    if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
    this.db = new Database(path);
    this.db.pragma("journal_mode = WAL");
    this.db.pragma("foreign_keys = ON");
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS migrations (version INTEGER PRIMARY KEY);
      CREATE TABLE IF NOT EXISTS products (id TEXT PRIMARY KEY, name TEXT NOT NULL, brand TEXT NOT NULL,
        category TEXT NOT NULL, description TEXT NOT NULL, image TEXT NOT NULL, price REAL NOT NULL CHECK(price >= 0),
        rating REAL NOT NULL CHECK(rating BETWEEN 0 AND 5), inStock INTEGER NOT NULL CHECK(inStock IN (0,1)));
      CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY CHECK(id = 1), value TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
        role TEXT NOT NULL CHECK(role IN ('admin','customer')), passwordHash TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS sessions (tokenHash TEXT PRIMARY KEY, userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS favorites (
        userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        productId TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        PRIMARY KEY (userId, productId));
    `);
    if (!this.db.prepare("SELECT version FROM migrations WHERE version = 2").get()) {
      this.db.transaction(() => {
        this.db.exec(`
          ALTER TABLE users ADD COLUMN address TEXT NOT NULL DEFAULT '';
          ALTER TABLE users ADD COLUMN city TEXT NOT NULL DEFAULT '';
          ALTER TABLE users ADD COLUMN zipcode TEXT NOT NULL DEFAULT '';
          CREATE TABLE orders (
            id TEXT PRIMARY KEY,
            userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            createdAt TEXT NOT NULL,
            value TEXT NOT NULL);
          CREATE INDEX orders_user_created ON orders(userId, createdAt DESC);
          INSERT INTO migrations VALUES (2);
        `);
      })();
    }
    this.initializeCatalog();
  }
  private initializeCatalog() {
    const migration = this.db.prepare("SELECT version FROM migrations WHERE version = ?");
    if (migration.get(1) && migration.get(3)) return;

    this.db.transaction(() => {
      const addBadges = !migration.get(3);
      if (addBadges) {
        this.db.exec(`
          ALTER TABLE products ADD COLUMN newProduct INTEGER NOT NULL DEFAULT 0 CHECK(newProduct IN (0,1));
          ALTER TABLE products ADD COLUMN popularProduct INTEGER NOT NULL DEFAULT 0 CHECK(popularProduct IN (0,1));
        `);
      }
      if (!migration.get(1)) {
        for (const product of seedProducts) this.saveProduct(product);
        this.saveSettings(defaultSettings);
        this.db.prepare("INSERT INTO migrations VALUES (1)").run();
      }
      if (addBadges) {
        const sampleIds = seedProducts.map((product) => product.id);
        const placeholders = sampleIds.map(() => "?").join(",");
        const selected = this.db
          .prepare(`SELECT id FROM products WHERE id IN (${placeholders}) ORDER BY random() LIMIT 6`)
          .all(...sampleIds) as { id: string }[];
        const update = this.db.prepare(
          "UPDATE products SET newProduct = ?, popularProduct = ? WHERE id = ?",
        );
        selected.forEach(({ id }, index) =>
          update.run(Number(index < 4), Number(index < 2 || index >= 4), id),
        );
        this.db.prepare("INSERT INTO migrations VALUES (3)").run();
      }
    })();
  }
  products() {
    return (
      this.db
        .prepare("SELECT * FROM products ORDER BY rowid")
        .all() as ProductRow[]
    ).map(readProduct);
  }
  product(id: string) {
    const row = this.db.prepare("SELECT * FROM products WHERE id = ?").get(id) as
      ProductRow | undefined;
    return row && readProduct(row);
  }
  saveProduct(product: Product) {
    this.db
      .prepare(
        `INSERT INTO products (id,name,brand,category,description,image,price,rating,inStock,newProduct,popularProduct)
      VALUES (@id,@name,@brand,@category,@description,@image,@price,@rating,@inStock,@newProduct,@popularProduct)
      ON CONFLICT(id) DO UPDATE SET name=excluded.name, brand=excluded.brand, category=excluded.category,
      description=excluded.description, image=excluded.image, price=excluded.price, rating=excluded.rating,
      inStock=excluded.inStock, newProduct=excluded.newProduct, popularProduct=excluded.popularProduct`,
      )
      .run({
        ...product,
        inStock: Number(product.inStock),
        newProduct: Number(product.newProduct),
        popularProduct: Number(product.popularProduct),
      });
  }
  deleteProduct(id: string) {
    return (
      this.db.prepare("DELETE FROM products WHERE id = ?").run(id).changes > 0
    );
  }
  settings(): Settings {
    return JSON.parse(
      (
        this.db.prepare("SELECT value FROM settings WHERE id = 1").get() as {
          value: string;
        }
      ).value,
    );
  }
  favorites(userId: string) {
    return (this.db.prepare(
      "SELECT p.* FROM products p JOIN favorites f ON p.id = f.productId WHERE f.userId = ? ORDER BY f.rowid DESC",
    ).all(userId) as ProductRow[]).map(readProduct);
  }
  addFavorite(userId: string, productId: string) {
    this.db.prepare(
      "INSERT INTO favorites (userId, productId) VALUES (?, ?) ON CONFLICT DO NOTHING",
    ).run(userId, productId);
  }
  removeFavorite(userId: string, productId: string) {
    this.db.prepare("DELETE FROM favorites WHERE userId = ? AND productId = ?")
      .run(userId, productId);
  }
  saveSettings(s: Settings) {
    this.db
      .prepare(
        "INSERT INTO settings VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET value=excluded.value",
      )
      .run(JSON.stringify(s));
  }
  account(email: string) {
    return this.db.prepare("SELECT * FROM users WHERE email = ?").get(email) as
      Account | undefined;
  }
  saveAccount(a: Account) {
    this.db
      .prepare(
        "INSERT INTO users (id,email,name,role,passwordHash,address,city,zipcode) VALUES (@id,@email,@name,@role,@passwordHash,@address,@city,@zipcode)",
      )
      .run(a);
  }
  updateUser(userId: string, info: UserInfo) {
    this.db.prepare(
      "UPDATE users SET name=@name, address=@address, city=@city, zipcode=@zipcode WHERE id=@id",
    ).run({ ...info, id: userId });
  }
  updatePassword(userId: string, passwordHash: string) {
    this.db.prepare("UPDATE users SET passwordHash = ? WHERE id = ?").run(passwordHash, userId);
  }
  orders(userId: string): Order[] {
    const rows = this.db.prepare(
      "SELECT value FROM orders WHERE userId = ? ORDER BY createdAt DESC, rowid DESC",
    ).all(userId) as { value: string }[];
    return rows.map((row) => JSON.parse(row.value) as Order);
  }
  order(userId: string, orderId: string): Order | undefined {
    const row = this.db.prepare("SELECT value FROM orders WHERE userId = ? AND id = ?")
      .get(userId, orderId) as { value: string } | undefined;
    return row ? JSON.parse(row.value) as Order : undefined;
  }
  saveOrder(order: Order) {
    this.db.prepare("INSERT INTO orders (id,userId,createdAt,value) VALUES (?,?,?,?)")
      .run(order.id, order.userId, order.createdAt, JSON.stringify(order));
  }
  saveSession(tokenHash: string, userId: string, expires: number) {
    this.db.prepare("DELETE FROM sessions WHERE expires <= ?").run(Date.now());
    this.db
      .prepare("INSERT INTO sessions VALUES (?, ?, ?)")
      .run(tokenHash, userId, expires);
  }
  session(hash: string) {
    return this.db
      .prepare(
        "SELECT u.id,u.email,u.name,u.role,u.address,u.city,u.zipcode FROM users u JOIN sessions s ON u.id=s.userId WHERE s.tokenHash=? AND s.expires > ?",
      )
      .get(hash, Date.now()) as User | undefined;
  }
  deleteSession(hash: string) {
    this.db.prepare("DELETE FROM sessions WHERE tokenHash=?").run(hash);
  }
  close() {
    this.db.close();
  }
}
