import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";

test("an account becomes an admin from the command line, never from the site", async ({ page }) => {
  const email = `owner-${Date.now()}@example.test`;
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Sign in to manage the store." })).toBeVisible();

  await page.goto("/sign-up?return=%2Fadmin");
  await page.getByRole("textbox", { name: "Email address" }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill("long enough");
  await page.getByLabel("Confirm password").fill("long enough");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "This account cannot manage the store." })).toBeVisible();

  execFileSync("node", ["backend/make-admin.js", email], {
    env: { ...process.env, DB_NAME: process.env.DB_NAME ?? "shop_test" },
  });
  await page.goto("/account");
  await page.getByRole("link", { name: "Manage the store" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading", { name: "Needs you" })).toBeVisible();

  await page.getByRole("link", { name: "View store" }).click();
  await expect(page.getByRole("link", { name: "Resonance home" }).first()).toBeVisible();
});
