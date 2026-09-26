import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import Database from "better-sqlite3";

describe("private post migration", () => {
  it("preserves existing post category and tag links", () => {
    const db = new Database(":memory:");
    try {
      db.pragma("foreign_keys = ON");
      db.exec(`
        CREATE TABLE posts (
          id text PRIMARY KEY NOT NULL, title text NOT NULL, slug text NOT NULL,
          excerpt text DEFAULT '' NOT NULL, content text NOT NULL, cover_image_url text,
          status text DEFAULT 'draft' NOT NULL, published_at integer,
          created_at integer NOT NULL, updated_at integer NOT NULL,
          CONSTRAINT posts_status_check CHECK(status in ('draft', 'published')),
          CONSTRAINT posts_published_at_check CHECK((status = 'published' and published_at is not null) or (status = 'draft' and published_at is null))
        );
        CREATE UNIQUE INDEX posts_slug_unique ON posts(slug);
        CREATE INDEX posts_status_published_at_idx ON posts(status, published_at);
        CREATE TABLE categories (id text PRIMARY KEY NOT NULL);
        CREATE TABLE tags (id text PRIMARY KEY NOT NULL);
        CREATE TABLE post_categories (
          post_id text NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
          category_id text NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
          PRIMARY KEY(post_id, category_id)
        );
        CREATE TABLE post_tags (
          post_id text NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
          tag_id text NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
          PRIMARY KEY(post_id, tag_id)
        );
      `);
      db.prepare("INSERT INTO posts(id,title,slug,content,status,published_at,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)")
        .run("post-1", "Existing", "existing", "body", "published", Date.now(), Date.now(), Date.now());
      db.exec("INSERT INTO categories(id) VALUES ('category-1'); INSERT INTO tags(id) VALUES ('tag-1'); INSERT INTO post_categories VALUES ('post-1', 'category-1'); INSERT INTO post_tags VALUES ('post-1', 'tag-1');");

      const migration = readFileSync(new URL("./0002_eager_lifeguard.sql", import.meta.url), "utf8");
      const statements = migration.split("--> statement-breakpoint").map((statement) => statement.trim()).filter(Boolean);
      db.transaction(() => { for (const statement of statements) db.exec(statement); })();

      assert.equal((db.prepare("SELECT count(*) AS count FROM post_categories").get() as { count: number }).count, 1);
      assert.equal((db.prepare("SELECT count(*) AS count FROM post_tags").get() as { count: number }).count, 1);
      assert.deepEqual(db.pragma("foreign_key_check"), []);
      assert.equal(db.prepare("INSERT INTO posts(id,title,slug,content,status,published_at,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)")
        .run("post-2", "Private", "private", "body", "private", null, Date.now(), Date.now()).changes, 1);
    } finally {
      db.close();
    }
  });
});
