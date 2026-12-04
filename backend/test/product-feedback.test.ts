import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { AuthService } from "../src/application/auth-service.js";
import { createApp } from "../src/http/app.js";
import { SqliteRepository } from "../src/infrastructure/sqlite-repository.js";

async function fixture(context: TestContext) {
  const directory = mkdtempSync(join(tmpdir(), "star-shop-feedback-"));
  const path = join(directory, "shop.sqlite");
  const repository = new SqliteRepository(path);
  const server = createApp(repository, { uploadDir: join(directory, "uploads"), secureCookie: false })
    .listen(0, "127.0.0.1");
  context.after(async () => {
    if (server.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
    repository.close();
    rmSync(directory, { recursive: true, force: true });
  });
  await new Promise<void>((resolve, reject) => server.once("listening", resolve).once("error", reject));
  const address = server.address();
  assert.ok(address && typeof address === "object");

  function visitor(initialCookie = "") {
    let cookie = initialCookie;
    return async (route: string, method = "GET", body?: unknown) => {
      const response = await fetch(`http://127.0.0.1:${address.port}/api${route}`, {
        method,
        headers: { "X-StarShop-Request": "1", Cookie: cookie, "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const issuedCookie = response.headers.get("set-cookie");
      if (issuedCookie) cookie = issuedCookie.split(";")[0];
      return response;
    };
  }
  async function customer(email = "customer@example.com") {
    const request = visitor();
    assert.equal((await request("/auth/register", "POST", {
      email, password: "feedback-test-password", name: "Shop Customer",
    })).status, 201);
    return request;
  }
  return { path, repository, visitor, customer };
}

test("guests and accounts can submit and replace ratings that appear in the catalog", async (context) => {
  const { path, repository, visitor, customer } = await fixture(context);
  const guest = visitor();
  const account = await customer();
  const initial = await guest("/products/1/feedback");
  assert.match(initial.headers.get("set-cookie") ?? "", /^starshop_guest=.*HttpOnly/);
  assert.deepEqual(await initial.json(), { myRating: null, comments: [] });

  for (const rating of [0, 0.5, 2.1, 5.5, "3.5"]) {
    assert.equal((await guest("/products/1/rating", "PUT", { rating })).status, 400);
  }
  assert.equal((await guest("/products/missing/rating", "PUT", { rating: 5 })).status, 404);
  assert.equal((await guest("/products/1/rating", "PUT", { rating: 3.5 })).status, 200);
  assert.equal((await (await guest("/products/1")).json()).rating, 3.5);
  assert.equal((await account("/products/1/rating", "PUT", { rating: 2.5 })).status, 200);
  assert.equal((await (await account("/products/1/feedback")).json()).myRating, 2.5);
  assert.equal((await (await guest("/products/1/feedback")).json()).myRating, 3.5);
  const catalog = await (await guest("/products")).json();
  assert.equal(catalog[0].rating, 3);
  assert.equal(catalog[0].ratingCount, 2);

  const updated = await (await guest("/products/1/rating", "PUT", { rating: 4.5 })).json();
  assert.equal(updated.rating, 3.5);
  assert.equal(updated.ratingCount, 2);
  repository.saveProduct({ ...repository.product("1")!, name: "Updated product" });
  const reopened = new SqliteRepository(path);
  try {
    assert.equal(reopened.product("1")!.rating, 3.5);
    assert.equal(reopened.product("1")!.ratingCount, 2);
    assert.equal(reopened.product("2")!.ratingCount, 0);
  } finally {
    reopened.close();
  }
});

test("product comments keep authors, timestamps, replies, and each visitor's current reaction", async (context) => {
  const { path, repository, visitor, customer } = await fixture(context);
  const guest = visitor();
  const namedGuest = visitor();
  const account = await customer();
  const product = "/products/1";

  assert.equal((await guest(`${product}/comments`, "POST", { body: " " })).status, 400);
  const posted = await guest(`${product}/comments`, "POST", { name: "  ", body: "  My first comment. " });
  assert.equal(posted.status, 201);
  const comment = await posted.json();
  assert.equal(comment.authorName, "Anonymous");
  assert.equal(comment.body, "My first comment.");
  assert.equal(comment.parentId, null);
  assert.equal(new Date(comment.createdAt).toISOString(), comment.createdAt);
  const reply = await (await namedGuest(`${product}/comments`, "POST", {
    name: "  A visitor  ", body: "Thanks for sharing.", parentId: comment.id,
  })).json();
  assert.equal(reply.authorName, "A visitor");
  assert.equal(reply.parentId, comment.id);
  const accountReply = await (await account(`${product}/comments`, "POST", {
    name: "Custom name", body: "Agreed!", parentId: reply.id,
  })).json();
  assert.equal(accountReply.authorName, "Shop Customer");
  assert.equal(accountReply.parentId, reply.id);
  assert.equal((await namedGuest("/products/2/comments", "POST", {
    body: "Wrong product", parentId: comment.id,
  })).status, 404);

  const reaction = `${product}/comments/${comment.id}/reaction`;
  assert.equal((await namedGuest(`/products/2/comments/${comment.id}/reaction`, "PUT", { reaction: "like" })).status, 404);
  assert.equal((await namedGuest(reaction, "PUT", { reaction: "other" })).status, 400);
  assert.equal((await namedGuest(reaction, "PUT", { reaction: "like" })).status, 200);
  assert.equal((await namedGuest(reaction, "PUT", { reaction: "like" })).status, 200);
  assert.equal((await account(reaction, "PUT", { reaction: "dislike" })).status, 200);
  const readerView = await (await guest(`${product}/feedback`)).json();
  assert.deepEqual(readerView.comments.map(({ id }: { id: string }) => id), [comment.id, reply.id, accountReply.id]);
  assert.deepEqual(readerView.comments[0], { ...comment, likes: 1, dislikes: 1, myReaction: null });
  const switched = await (await namedGuest(reaction, "PUT", { reaction: "dislike" })).json();
  assert.deepEqual(switched, { ...comment, likes: 0, dislikes: 2, myReaction: "dislike" });
  const removed = await (await account(reaction, "PUT", { reaction: null })).json();
  assert.deepEqual(removed, { ...comment, likes: 0, dislikes: 1, myReaction: null });

  const reopened = new SqliteRepository(path);
  try {
    const restored = reopened.comments("1", "different-visitor");
    assert.equal(restored[0].dislikes, 1);
    assert.equal(restored[1].parentId, comment.id);
    assert.equal(restored[1].createdAt, reply.createdAt);
  } finally {
    reopened.close();
  }
  assert.equal(repository.deleteProduct("1"), true);
  assert.equal((await guest(`${product}/feedback`)).status, 404);
  assert.deepEqual(repository.comments("1", "different-visitor"), []);
});

test("comment history shows only the signed-in account's comments and replies", async (context) => {
  const { repository, visitor, customer } = await fixture(context);
  const guest = visitor();
  const owner = await customer();
  const sameName = await customer("another-customer@example.com");
  const { user } = await (await owner("/auth/me")).json();
  const history = "/profile/comments";
  assert.equal((await guest(history)).status, 401);
  assert.deepEqual(await (await owner(history)).json(), []);

  const guestResponse = await guest("/products/2/comments", "POST", {
    name: user.name, body: "Guest post under the same name", authorUserId: user.id,
  });
  assert.equal(guestResponse.status, 201);
  const guestPost = await guestResponse.json();
  assert.equal(guestPost.authorName, user.name);

  const firstResponse = await owner("/products/1/comments", "POST", { body: "My product comment" });
  assert.equal(firstResponse.status, 201);
  const first = await firstResponse.json();
  assert.equal(Object.hasOwn(first, "authorUserId"), false);
  const replyResponse = await owner("/products/2/comments", "POST", {
    body: "My reply", parentId: guestPost.id,
  });
  assert.equal(replyResponse.status, 201);
  const reply = await replyResponse.json();
  assert.equal((await sameName("/products/1/comments", "POST", { body: "Someone else's comment" })).status, 201);

  assert.deepEqual(await (await owner(history)).json(), [
    { id: reply.id, productId: "2", productName: repository.product("2")!.name, body: reply.body, createdAt: reply.createdAt },
    { id: first.id, productId: "1", productName: repository.product("1")!.name, body: first.body, createdAt: first.createdAt },
  ]);
  const otherHistory = await (await sameName(`${history}?userId=${user.id}`)).json();
  assert.deepEqual(otherHistory.map(({ body }: { body: string }) => body), ["Someone else's comment"]);
  assert.equal(repository.deleteProduct("2"), true);
  const remaining = await (await owner(history)).json();
  assert.deepEqual(remaining.map(({ id }: { id: string }) => id), [first.id]);
});

test("existing comments survive the ownership migration without being assigned by name", async (context) => {
  const { path, repository, customer } = await fixture(context);
  const owner = await customer();
  const { user } = await (await owner("/auth/me")).json();
  const response = await owner("/products/1/comments", "POST", { body: "A comment from the old schema" });
  assert.equal(response.status, 201);
  const comment = await response.json();
  repository.db.exec(`
    DROP INDEX product_comments_author_created;
    ALTER TABLE product_comments DROP COLUMN authorUserId;
    DELETE FROM migrations WHERE version = 5;
  `);
  const migrated = new SqliteRepository(path);
  try {
    assert.equal(migrated.comments("1", `user:${user.id}`)[0].id, comment.id);
    assert.deepEqual(migrated.commentHistory(user.id), []);
  } finally {
    migrated.close();
  }
});

test("only admins can view all comments and delete a comment with its entire reply thread", async (context) => {
  const { repository, visitor, customer } = await fixture(context);
  const guest = visitor();
  const owner = await customer();
  const admin = visitor();
  const credentials = { email: "admin@example.com", password: "feedback-admin-password" };
  new AuthService(repository).register(credentials.email, credentials.password, "Shop Admin", "admin");
  assert.equal((await admin("/auth/login", "POST", credentials)).status, 200);

  const comments = "/products/1/comments";
  const root = await (await owner(comments, "POST", { body: "Root comment" })).json();
  const reply = await (await owner(comments, "POST", { body: "Reply to delete", parentId: root.id })).json();
  const child = await (await guest(comments, "POST", { body: "Guest reply to delete", parentId: reply.id })).json();
  const nested = await (await owner(comments, "POST", { body: "Nested reply to delete", parentId: child.id })).json();
  const sibling = await (await owner(comments, "POST", { body: "Reply to keep", parentId: root.id })).json();
  const other = await (await guest("/products/2/comments", "POST", { name: "A visitor", body: "Another product's comment" })).json();
  const target = `${comments}/${reply.id}`;
  assert.equal((await guest(`${comments}/${nested.id}/reaction`, "PUT", { reaction: "like" })).status, 200);

  const all = "/admin/comments";
  assert.equal((await guest(all)).status, 401);
  assert.equal((await owner(all)).status, 403);
  const listing = await admin(all);
  assert.equal(listing.status, 200);
  assert.deepEqual(await listing.json(), [other, sibling, nested, child, reply, root].map((comment) => {
    const productId = comment.id === other.id ? "2" : "1";
    return {
      id: comment.id, productId, productName: repository.product(productId)!.name,
      authorName: comment.authorName, body: comment.body, createdAt: comment.createdAt,
    };
  }));
  assert.equal(child.authorName, "Anonymous");

  assert.equal((await guest(target, "DELETE")).status, 401);
  assert.equal((await owner(target, "DELETE")).status, 403);
  assert.equal((await admin(`/products/2/comments/${reply.id}`, "DELETE")).status, 404);
  assert.deepEqual(repository.comments("1", "different-visitor").map(({ id }) => id), [root.id, reply.id, child.id, nested.id, sibling.id]);

  const deletion = await admin(target, "DELETE");
  assert.equal(deletion.status, 200);
  assert.deepEqual(new Set((await deletion.json()).deletedIds), new Set([reply.id, child.id, nested.id]));
  assert.equal((await admin(target, "DELETE")).status, 404);
  assert.deepEqual((await (await owner("/profile/comments")).json()).map(({ id }: { id: string }) => id), [sibling.id, root.id]);
  assert.deepEqual(repository.comments("1", "different-visitor"), [root, sibling]);
  assert.equal(repository.db.prepare("SELECT 1 FROM comment_reactions WHERE commentId = ?").get(nested.id), undefined);

  assert.equal((await admin(`${comments}/${root.id}`, "DELETE")).status, 200);
  assert.deepEqual(repository.comments("1", "different-visitor"), []);
  assert.deepEqual((await (await admin(all)).json()).map(({ id }: { id: string }) => id), [other.id]);
});
