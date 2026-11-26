import { expect, test } from "./fixtures";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Kanban columns" })).toBeVisible();
});

test("opens, dismisses, and signs out from the profile by touch", async ({ page }) => {
  const trigger = page.getByRole("button", { name: "Profile for Board Tester" });
  const profile = page.getByRole("region", { name: "Profile", exact: true });

  await trigger.tap();
  await expect(profile).toBeInViewport({ ratio: 1 });
  await expect(profile.getByText("tester@example.test")).toBeVisible();
  await page.getByRole("banner").getByText("Kanban", { exact: true }).tap();
  await expect(profile).toBeHidden();

  await trigger.tap();
  await profile.getByRole("button", { name: "Sign out" }).tap();
  await expect(page.getByRole("heading", { name: "Sign in to Kanban" })).toBeVisible();
});

test("the board scrolls independently and supports adding a card in the last column", async ({ page }) => {
  const board = page.getByRole("region", { name: "Kanban columns" });
  const done = page.getByRole("region", { name: "Done", exact: true });
  await expect(board).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    await page.evaluate(() => window.innerWidth),
  );
  await board.evaluate((element) => { element.scrollLeft = element.scrollWidth; });
  await expect(done).toBeInViewport();
  await done.getByRole("button", { name: "Add card to Done" }).tap();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "Title" }).fill("Mobile card");
  await dialog.getByRole("button", { name: "Add card" }).tap();
  await expect(done.getByRole("heading", { name: "Mobile card" })).toBeVisible();
});

test("a touch hold and drag moves a card between visible columns", async ({ page }) => {
  const backlog = page.getByRole("region", { name: "Backlog", exact: true });
  const todo = page.getByRole("region", { name: "To Do", exact: true });
  const heading = backlog.getByRole("heading", { name: "Research competitor sites" });
  const start = (await heading.boundingBox())!;
  const end = (await todo.boundingBox())!;
  const session = await page.context().newCDPSession(page);
  const x = start.x + start.width / 2;
  const y = start.y + start.height / 2;

  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  await expect(backlog.getByRole("article").first()).toHaveAttribute("data-dragging", "true");
  await session.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x: end.x + 65, y }],
  });
  await expect(todo).toHaveAttribute("data-drop-target", "true");
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });

  await expect(todo.getByRole("heading", { name: "Research competitor sites" })).toBeVisible();
  await expect(backlog.getByRole("heading", { name: "Research competitor sites" })).toHaveCount(0);
});

test("touch-dragging from card details reorders cards and shows the insertion point", async ({ page }) => {
  const backlog = page.getByRole("region", { name: "Backlog", exact: true });
  const details = backlog.getByText("Collect examples of navigation, pricing pages, and onboarding flows.");
  const start = (await details.boundingBox())!;
  const target = (await backlog.getByRole("article").nth(1).boundingBox())!;
  const session = await page.context().newCDPSession(page);
  const x = start.x + start.width / 2;
  const y = start.y + start.height / 2;

  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  await expect(backlog.getByRole("article").first()).toHaveAttribute("data-dragging", "true");
  await session.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x, y: target.y + target.height * 0.75 }],
  });
  await expect(backlog.getByRole("article").last()).toHaveAttribute("data-drop-before", "true");
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });

  await expect(backlog.getByRole("heading", { level: 3 })).toHaveText([
    "Plan the resource hub", "Research competitor sites", "Audit mobile experience",
  ]);
});

test("swiping from a card before the hold scrolls the board", async ({ page }) => {
  const board = page.getByRole("region", { name: "Kanban columns" });
  const headings = page.getByRole("region", { name: "Backlog", exact: true }).getByRole("heading", { level: 3 });
  const start = (await headings.first().boundingBox())!;
  const session = await page.context().newCDPSession(page);
  const x = start.x + start.width - 10;
  const y = start.y + start.height / 2;

  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  for (const distance of [32, 64, 96, 128]) {
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove", touchPoints: [{ x: x - distance, y }],
    });
  }
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect.poll(() => board.evaluate((element) => element.scrollLeft)).toBeGreaterThan(20);
  await expect(headings).toHaveText(["Research competitor sites", "Plan the resource hub", "Audit mobile experience"]);
});

test("holding a dragged card at the edge scrolls to the last column", async ({ page }) => {
  const backlog = page.getByRole("region", { name: "Backlog", exact: true });
  const done = page.getByRole("region", { name: "Done", exact: true });
  const heading = backlog.getByRole("heading", { name: "Research competitor sites" });
  const { x, y, width, height } = (await heading.boundingBox())!;
  const session = await page.context().newCDPSession(page);
  const touchY = y + height / 2;

  await expect(done).not.toBeInViewport();
  await session.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: x + width / 2, y: touchY }],
  });
  await expect(backlog.getByRole("article").first()).toHaveAttribute("data-dragging", "true");
  await session.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x: page.viewportSize()!.width - 5, y: touchY }],
  });
  await expect(done).toBeInViewport({ ratio: 0.6 });
  const target = (await done.boundingBox())!;
  await session.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x: target.x + target.width / 2, y: touchY }],
  });
  await expect(done).toHaveAttribute("data-drop-target", "true");
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });

  await expect(done.getByRole("heading", { name: "Research competitor sites" })).toBeVisible();
});
