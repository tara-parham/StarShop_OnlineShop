import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { SqliteRepository } from "../src/infrastructure/sqlite-repository.js";

test("existing catalogs gain sample badges without tagging custom products or rerolling", () => {
  const directory = mkdtempSync(join(tmpdir(), "star-shop-badges-"));
  const path = join(directory, "shop.sqlite");
  let repository = new SqliteRepository(path);
  try {
    const sample = repository.product("1")!;
    repository.saveProduct({ ...sample, id: "custom-product", name: "Custom product" });
    repository.deleteProduct("2");
    repository.db.exec(`
      ALTER TABLE products DROP COLUMN newProduct;
      ALTER TABLE products DROP COLUMN popularProduct;
      DELETE FROM migrations WHERE version = 3;
    `);
    repository.close();
    repository = new SqliteRepository(path);

    assert.equal(repository.product("2"), undefined);
    const custom = repository.product("custom-product")!;
    assert.equal(custom.name, "Custom product");
    assert.equal(custom.newProduct, false);
    assert.equal(custom.popularProduct, false);

    const products = repository.products();
    assert.equal(products.filter((product) => product.newProduct === true).length, 4);
    assert.equal(products.filter((product) => product.popularProduct === true).length, 4);
    const overlapping = products.filter((product) => product.newProduct && product.popularProduct);
    assert.equal(overlapping.length, 2);
    for (const product of products) {
      repository.saveProduct({ ...product, newProduct: false, popularProduct: false });
    }
    repository.close();
    repository = new SqliteRepository(path);
    assert.equal(repository.products().some((product) => product.newProduct || product.popularProduct), false);
  } finally {
    if (repository.db.open) repository.close();
    rmSync(directory, { recursive: true, force: true });
  }
});
