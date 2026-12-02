import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { createApp } from "../src/http/app.js";
import { SqliteRepository } from "../src/infrastructure/sqlite-repository.js";
import { AuthService } from "../src/application/auth-service.js";
import type { Order } from "../src/domain/models.js";

test("profiles and orders are validated, private, and persistent", async () => {
  const temp = mkdtempSync(join(tmpdir(), "star-shop-account-"));
  const path = join(temp, "shop.sqlite");
  let repository = new SqliteRepository(path);
  const server = createApp(repository, {
    uploadDir: join(temp, "uploads"), secureCookie: false,
  }).listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const base = `http://127.0.0.1:${address.port}/api`;
  async function request(path: string, method = "GET", cookie = "", body?: unknown) {
    return fetch(`${base}${path}`, {
      method,
      headers: { "X-StarShop-Request": "1", "Content-Type": "application/json", Cookie: cookie },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }
  async function register(email: string) {
    const response = await request("/auth/register", "POST", "", {
      email, name: "Customer", password: "account-test-password",
    });
    assert.equal(response.status, 201);
    return {
      cookie: response.headers.get("set-cookie")!.split(";")[0],
      user: (await response.json()).user,
    };
  }
  try {
    assert.equal((await request("/profile", "PUT", "", {})).status, 401);
    assert.equal((await request("/profile/password", "PUT", "", {})).status, 401);
    assert.equal((await request("/orders")).status, 401);
    assert.equal((await request("/orders/missing")).status, 401);
    assert.equal((await request("/orders", "POST", "", {})).status, 401);
    const first = await register("first@example.com");
    const second = await register("second@example.com");
    assert.equal(first.user.address, "");
    const info = { name: "Updated Customer", email: first.user.email, address: "12 Main St", city: "Boston", zipcode: "02108" };
    assert.equal((await request("/profile", "PUT", first.cookie, { ...info, email: "invalid" })).status, 400);
    assert.equal((await request("/profile", "PUT", first.cookie, { ...info, name: " " })).status, 400);
    assert.equal((await request("/profile", "PUT", first.cookie, { ...info, address: "a".repeat(301) })).status, 400);
    assert.equal((await request("/profile", "PUT", first.cookie, { ...info, email: second.user.email })).status, 400);
    assert.equal((await request("/profile", "PUT", first.cookie, { ...info, email: "changed@example.com" })).status, 400);
    assert.equal(repository.account("changed@example.com"), undefined);
    assert.equal(repository.account(first.user.email)?.name, "Customer");
    const saved = await request("/profile", "PUT", first.cookie, { ...info, role: "admin", id: second.user.id, passwordHash: "overwritten" });
    assert.equal(saved.status, 200);
    assert.deepEqual((await saved.json()).user, { ...info, id: first.user.id, role: "customer" });
    const me = (await (await request("/auth/me", "GET", first.cookie)).json()).user;
    assert.deepEqual(me, { ...info, id: first.user.id, role: "customer" });
    assert.equal("passwordHash" in me, false);
    assert.equal((await (await request("/auth/me", "GET", second.cookie)).json()).user.name, "Customer");
    const login = await request("/auth/login", "POST", "", { email: info.email, password: "account-test-password" });
    assert.equal(login.status, 200);
    assert.equal((await login.json()).user.address, info.address);
    assert.deepEqual(await (await request("/orders", "GET", first.cookie)).json(), []);

    const newPassword = "new-account-test-password";
    const passwordHash = repository.account(info.email)!.passwordHash;
    assert.equal((await request("/profile/password", "PUT", first.cookie, { oldPassword: "wrong-password", newPassword })).status, 400);
    for (const newPassword of ["short", "a".repeat(129)]) {
      assert.equal((await request("/profile/password", "PUT", first.cookie, { oldPassword: "account-test-password", newPassword })).status, 400);
    }
    assert.equal((await request("/profile/password", "PUT", first.cookie, { newPassword })).status, 400);
    assert.equal(repository.account(info.email)!.passwordHash, passwordHash);
    const passwordResponse = await request("/profile/password", "PUT", first.cookie, {
      oldPassword: "account-test-password", newPassword, userId: second.user.id,
    });
    assert.equal(passwordResponse.status, 204);
    const updatedHash = repository.account(info.email)!.passwordHash;
    assert.notEqual(updatedHash, passwordHash);
    assert.notEqual(updatedHash, newPassword);
    assert.match(updatedHash, /^[a-f0-9]{32}:[a-f0-9]{128}$/);
    assert.equal((await request("/auth/login", "POST", "", { email: info.email, password: "account-test-password" })).status, 401);
    const updatedLogin = await request("/auth/login", "POST", "", { email: info.email, password: newPassword });
    assert.equal(updatedLogin.status, 200);
    assert.deepEqual((await updatedLogin.json()).user, me);
    assert.equal(new AuthService(repository).login(second.user.email, "account-test-password").id, second.user.id);

    const product = repository.products().find((item) => item.inStock)!;
    const input = { shipping: info, items: [{ productId: product.id, quantity: 2, price: 0.01 }], total: 0.02, userId: second.user.id };
    for (const quantity of [0, -1, 1.5, 100]) {
      assert.equal((await request("/orders", "POST", first.cookie, { ...input, items: [{ productId: product.id, quantity }] })).status, 400);
    }
    assert.equal((await request("/orders", "POST", first.cookie, { ...input, items: [] })).status, 400);
    assert.equal((await request("/orders", "POST", first.cookie, { ...input, items: [...input.items, ...input.items] })).status, 400);
    assert.equal((await request("/orders", "POST", first.cookie, { ...input, shipping: { ...info, address: "" } })).status, 400);
    assert.equal((await request("/orders", "POST", first.cookie, { ...input, items: [{ productId: "missing", quantity: 1 }] })).status, 404);
    const unavailable = repository.products().find((item) => !item.inStock)!;
    assert.equal((await request("/orders", "POST", first.cookie, { ...input, items: [{ productId: unavailable.id, quantity: 1 }] })).status, 409);
    assert.deepEqual(repository.orders(first.user.id), []);

    const response = await request("/orders", "POST", first.cookie, input);
    assert.equal(response.status, 201);
    const order = await response.json() as Order;
    assert.equal(order.userId, first.user.id);
    assert.equal(order.total, Math.round(product.price * 100) * 2 / 100);
    assert.equal(order.items[0].name, product.name);
    assert.equal(order.items[0].price, product.price);
    assert.deepEqual(order.shipping, info);
    assert.deepEqual(await (await request("/orders", "GET", first.cookie)).json(), [order]);
    assert.deepEqual(await (await request("/orders", "GET", second.cookie)).json(), []);
    assert.deepEqual(await (await request(`/orders/${order.id}`, "GET", first.cookie)).json(), order);
    assert.equal((await request(`/orders/${order.id}`, "GET", second.cookie)).status, 404);
    assert.equal((await request("/orders/missing", "GET", first.cookie)).status, 404);
    repository.saveProduct({ ...product, name: "New name", price: 999 });
    repository.deleteProduct(product.id);
    assert.deepEqual(repository.orders(first.user.id), [order]);
    assert.deepEqual(await (await request(`/orders/${order.id}`, "GET", first.cookie)).json(), order);
    assert.equal((await request("/auth/logout", "POST", first.cookie)).status, 204);
    assert.equal((await request("/orders", "GET", first.cookie)).status, 401);
    assert.equal((await request("/profile", "PUT", first.cookie, info)).status, 401);
    assert.equal((await request("/profile/password", "PUT", first.cookie, { oldPassword: newPassword, newPassword: "another-password" })).status, 401);
    assert.equal((await request(`/orders/${order.id}`, "GET", first.cookie)).status, 401);

    await new Promise<void>((resolve) => server.close(() => resolve()));
    repository.close();
    repository = new SqliteRepository(path);
    assert.deepEqual(repository.orders(first.user.id), [order]);
    assert.deepEqual(new AuthService(repository).login(info.email, newPassword), me);
    assert.throws(() => new AuthService(repository).login(info.email, "account-test-password"));
    assert.deepEqual(repository.order(first.user.id, order.id), order);
    assert.equal(repository.order(second.user.id, order.id), undefined);
    assert.deepEqual(repository.orders(second.user.id), []);
  } finally {
    if (server.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
    repository.close();
    rmSync(temp, { recursive: true, force: true });
  }
});

test("existing databases migrate without losing accounts or sessions", () => {
  const temp = mkdtempSync(join(tmpdir(), "star-shop-migration-"));
  const path = join(temp, "shop.sqlite");
  const database = new Database(path);
  database.exec(`
    CREATE TABLE migrations (version INTEGER PRIMARY KEY);
    INSERT INTO migrations VALUES (1);
    CREATE TABLE users (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
      role TEXT NOT NULL, passwordHash TEXT NOT NULL);
    CREATE TABLE sessions (tokenHash TEXT PRIMARY KEY, userId TEXT NOT NULL REFERENCES users(id), expires INTEGER NOT NULL);
    INSERT INTO users VALUES ('existing', 'existing@example.com', 'Existing Customer', 'customer', 'hash');
  `);
  database.prepare("INSERT INTO sessions VALUES ('token', 'existing', ?)").run(Date.now() + 60_000);
  database.close();
  const repository = new SqliteRepository(path);
  try {
    assert.equal(repository.account("existing@example.com")?.passwordHash, "hash");
    assert.deepEqual(repository.session("token"), {
      id: "existing", email: "existing@example.com", name: "Existing Customer", role: "customer",
      address: "", city: "", zipcode: "",
    });
    assert.deepEqual(repository.orders("existing"), []);
  } finally {
    repository.close();
    rmSync(temp, { recursive: true, force: true });
  }
});
