import { expect, test } from "./fixtures";

test.describe("signed out", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("presents ThunderID sign-in and protects board reads and writes", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Sign in to Kanban" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign in with ThunderID" })).toBeEnabled();
    await expect(page.getByRole("button", { name: /profile for/i })).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Kanban columns" })).toHaveCount(0);

    const providers = await page.request.get("/api/auth/providers");
    expect(providers.ok()).toBeTruthy();
    const { thunderid } = await providers.json();
    expect(thunderid.callbackUrl).toBe(`${new URL(page.url()).origin}/api/auth/callback/thunderid`);
    expect(thunderid.type).toBe("oidc");

    const read = await page.request.get("/api/board");
    expect(read.status()).toBe(401);
    expect(read.headers()["cache-control"]).toBe("no-store");
    const write = await page.request.patch("/api/board", {
      data: { expectedRevision: 0, change: { type: "deleteCard", cardId: "research" } },
    });
    expect(write.status()).toBe(401);
  });
});

test("opens and dismisses the profile, then blocks the board after sign-out", async ({ browserName, page }) => {
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Profile for Board Tester" });
  const profile = page.getByRole("region", { name: "Profile", exact: true });
  const signOut = profile.getByRole("button", { name: "Sign out" });
  await expect(trigger).toBeVisible();
  await expect(profile).toBeHidden();
  await expect(page.getByRole("heading", { name: "Research competitor sites" })).toBeVisible();
  expect((await page.request.get("/api/board")).status()).toBe(200);

  await trigger.press("Enter");
  await expect(profile.getByText("Board Tester", { exact: true })).toBeVisible();
  await expect(profile.getByText("tester@example.test")).toBeVisible();
  await expect(profile.getByText("ThunderID", { exact: true })).toBeVisible();
  // On macOS, WebKit uses Option+Tab to include buttons in keyboard navigation.
  await page.keyboard.press(browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab");
  await expect(signOut).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(profile).toBeHidden();
  await expect(trigger).toBeFocused();

  await trigger.click();
  await expect(profile).toBeVisible();
  await page.getByRole("banner").getByText("Kanban", { exact: true }).click();
  await expect(profile).toBeHidden();

  await trigger.click();
  await signOut.click();
  await expect(page.getByRole("heading", { name: "Sign in to Kanban" })).toBeVisible();
  expect((await page.request.get("/api/board")).status()).toBe(401);
});

test("rejects a tampered session cookie", async ({ context, page, server }) => {
  await context.addCookies([{
    name: "authjs.session-token",
    value: `invalid-${server.sessionToken}`,
    url: server.url,
    httpOnly: true,
  }]);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Sign in to Kanban" })).toBeVisible();
  expect((await page.request.get("/api/board")).status()).toBe(401);
});
