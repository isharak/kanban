import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";

function column(page: Page, name: string) {
  return page.getByRole("region", { name, exact: true });
}

async function dragCard(page: Page, source: Locator, destination: Locator | "outside", targetY = 0.5) {
  await expect(page.getByText("Saving changes…", { exact: true })).toHaveCount(0);
  await source.scrollIntoViewIfNeeded();
  if (destination !== "outside") await destination.scrollIntoViewIfNeeded();
  const sourceBox = (await source.boundingBox())!;
  const targetBox = destination === "outside" ? null : await destination.boundingBox();

  await page.mouse.move(sourceBox.x + sourceBox.width / 2, sourceBox.y + sourceBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(sourceBox.x + sourceBox.width / 2 + 8, sourceBox.y + sourceBox.height / 2, {
    steps: 3,
  });
  await page.mouse.move(
    targetBox ? targetBox.x + targetBox.width / 2 : 12,
    targetBox ? targetBox.y + targetBox.height * targetY : 12,
    { steps: 18 },
  );
  await page.mouse.up();
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Kanban columns" })).toBeVisible();
});

test("opens one populated board with exactly five columns and no browser errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.reload();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Project board");
  await expect(page.getByRole("heading", { level: 2 })).toHaveText([
    "Backlog", "To Do", "In Progress", "In Review", "Done",
  ]);
  await expect(page.getByRole("article")).toHaveCount(12);
  await expect(page.getByText("12 cards", { exact: true })).toBeVisible();
  await expect(column(page, "Backlog").getByRole("article").first()).toContainText(
    "Collect examples of navigation, pricing pages, and onboarding flows.",
  );
  expect(errors).toEqual([]);
});

test("renames a column, rejects whitespace, and restores focus after cancel", async ({ page }) => {
  await page.getByRole("button", { name: "Rename In Progress" }).click();
  const dialog = page.getByRole("dialog", { name: "Rename column" });
  const name = dialog.getByRole("textbox", { name: "Column name" });

  await expect(name).toBeFocused();
  await expect(name).toHaveValue("In Progress");
  await name.fill("   ");
  await expect(dialog.getByRole("button", { name: "Save name" })).toBeDisabled();
  await name.fill("  Building  ");
  await name.press("Enter");
  await expect(column(page, "Building").getByRole("article")).toHaveCount(2);

  const rename = page.getByRole("button", { name: "Rename Building" });
  await expect(rename).toBeFocused();
  await rename.click();
  await name.fill("Discarded name");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(rename).toBeFocused();
  await expect(column(page, "Building")).toBeVisible();
  await expect(page.getByText("Discarded name")).toHaveCount(0);
});

test("adds cards with multiline or empty details in the selected column", async ({ page }) => {
  const review = column(page, "In Review");
  const add = review.getByRole("button", { name: "Add card to In Review" });
  await add.click();
  const dialog = page.getByRole("dialog", { name: "Add a card" });
  const title = dialog.getByRole("textbox", { name: "Title" });
  const submit = dialog.getByRole("button", { name: "Add card", exact: true });

  await expect(title).toBeFocused();
  await expect(submit).toBeDisabled();
  await title.fill("  ");
  await expect(submit).toBeDisabled();
  await title.fill("  Test the release  ");
  await dialog.getByRole("textbox", { name: "Details" }).fill("Check the homepage.\nCheck the mobile navigation.");
  await submit.click();
  await expect(review.getByRole("article").last().getByRole("heading")).toHaveText("Test the release");
  await expect(review.getByRole("article").last().locator("p")).toHaveText(
    "Check the homepage.\nCheck the mobile navigation.",
    { useInnerText: true },
  );
  await expect(page.getByText("13 cards", { exact: true })).toBeVisible();

  await add.click();
  await title.fill("Title only");
  await submit.click();
  await expect(review.getByRole("article").last()).toHaveText("Title only");
  await expect(page.getByText("14 cards", { exact: true })).toBeVisible();
});

test("confirms deletion, shows the empty column, and accepts a drop there", async ({ page }) => {
  const done = column(page, "Done");
  await done.getByRole("button", { name: "Delete Kick off the redesign" }).press("Enter");
  const dialog = page.getByRole("dialog", { name: "Delete card?" });
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(done.getByRole("article")).toHaveCount(2);

  for (const title of ["Kick off the redesign", "Capture analytics baseline"]) {
    await done.getByRole("button", { name: `Delete ${title}` }).click();
    await dialog.getByRole("button", { name: "Delete card" }).click();
    await expect(done.getByRole("heading", { name: title })).toHaveCount(0);
  }
  await expect(done.getByText("Drop a card here")).toBeVisible();
  await expect(page.getByText("10 cards", { exact: true })).toBeVisible();

  const review = column(page, "In Review");
  await dragCard(page, review.getByRole("heading", { name: "Review sitemap" }), done);
  await expect(done.getByRole("heading", { name: "Review sitemap" })).toBeVisible();
  await expect(review.getByRole("heading", { name: "Review sitemap" })).toHaveCount(0);
  await expect(done.getByText("Drop a card here")).toHaveCount(0);
  await expect(page.getByText("10 cards", { exact: true })).toBeVisible();
});

test("drags from card text, inserts between cards, and discards off-board drops", async ({ page }) => {
  const backlog = column(page, "Backlog");
  const progress = column(page, "In Progress");
  const title = "Research competitor sites";
  const heading = backlog.getByRole("heading", { name: title });
  const destination = progress.getByRole("article").last();

  await dragCard(page, heading, "outside");
  await expect(heading).toBeVisible();

  await dragCard(page, heading, destination, 0.25);
  await expect(progress.getByRole("heading", { level: 3 })).toHaveText([
    "Design homepage wireframes", title, "Build the navigation",
  ]);
  await expect(heading).toHaveCount(0);
  await expect(page.getByRole("article")).toHaveCount(12);
});

test("reorders cards in both directions within a column", async ({ page }) => {
  const backlog = column(page, "Backlog");
  const headings = backlog.getByRole("heading", { level: 3 });
  const title = "Research competitor sites";
  const dragFrom = backlog.getByText("Collect examples of navigation, pricing pages, and onboarding flows.");

  await dragCard(page, dragFrom, backlog.getByRole("article").last(), 0.75);
  await expect(headings).toHaveText(["Plan the resource hub", "Audit mobile experience", title]);

  await dragCard(page, dragFrom, backlog.getByRole("article").first(), 0.25);
  await expect(headings).toHaveText([title, "Plan the resource hub", "Audit mobile experience"]);
});

test("reorders a focused card with the keyboard and keeps its focus", async ({ page }) => {
  const backlog = column(page, "Backlog");
  const title = "Research competitor sites";
  const card = backlog.getByRole("article", { name: title });
  await card.focus();
  await page.keyboard.press("Space");
  await expect(card).toHaveAttribute("data-dragging", "true");
  await page.keyboard.press("ArrowDown");
  await expect(backlog.getByRole("article").last()).toHaveAttribute("data-drop-before", "true");
  await page.keyboard.press("Space");

  await expect(backlog.getByRole("heading", { level: 3 })).toHaveText([
    "Plan the resource hub", title, "Audit mobile experience",
  ]);
  await expect(card).toBeFocused();
});

test("moves and cancels a card with the keyboard", async ({ page }) => {
  const title = "Write homepage copy";
  const card = page.getByRole("article", { name: title });
  const progress = column(page, "In Progress");

  await card.focus();
  await page.keyboard.press("Space");
  await expect(card).toHaveAttribute("data-dragging", "true");
  await page.keyboard.press("ArrowRight");
  await expect(progress).toHaveAttribute("data-drop-target", "true");
  await page.keyboard.press("Escape");
  await expect(progress).not.toHaveAttribute("data-drop-target", "true");
  await expect(card).not.toHaveAttribute("data-dragging", "true");
  await expect(card).toBeVisible();

  await card.focus();
  await page.keyboard.press("Space");
  await expect(card).toHaveAttribute("data-dragging", "true");
  await page.keyboard.press("ArrowRight");
  await expect(progress).toHaveAttribute("data-drop-target", "true");
  await page.keyboard.press("Space");
  await expect(progress.getByRole("heading", { name: title })).toBeVisible();
  await expect(card).toBeFocused();
});

test("renames, additions, deletions and card order survive refresh and restart", async ({ page, server }) => {
  await page.getByRole("button", { name: "Rename Backlog" }).click();
  await page.getByRole("textbox", { name: "Column name" }).fill("Ideas");
  await page.getByRole("button", { name: "Save name" }).click();

  const ideas = column(page, "Ideas");
  await ideas.getByRole("button", { name: "Add card to Ideas" }).click();
  const add = page.getByRole("dialog", { name: "Add a card" });
  await add.getByRole("textbox", { name: "Title" }).fill("Persistent card");
  await add.getByRole("textbox", { name: "Details" }).fill("These details survive a restart.");
  await add.getByRole("button", { name: "Add card" }).click();
  await page.getByRole("button", { name: "Delete Plan the resource hub" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete card" }).click();

  const card = ideas.getByRole("article", { name: "Persistent card" });
  await dragCard(page, card.getByRole("heading"), ideas.getByRole("article").first(), 0.25);
  await expect(ideas.getByRole("article").first()).toHaveText(/Persistent card/);
  const progress = column(page, "In Progress");
  await dragCard(page, ideas.getByRole("heading", { name: "Research competitor sites" }), progress.getByRole("article").last(), 0.25);
  await expect(progress.getByRole("heading", { name: "Research competitor sites" })).toBeVisible();
  await expect(page.getByText("Saving changes…", { exact: true })).toHaveCount(0);

  async function expectSavedBoard() {
    await expect(ideas.getByRole("heading", { level: 3 })).toHaveText(["Persistent card", "Audit mobile experience"]);
    await expect(card).toContainText("These details survive a restart.");
    await expect(progress.getByRole("heading", { level: 3 })).toHaveText([
      "Design homepage wireframes", "Research competitor sites", "Build the navigation",
    ]);
    await expect(page.getByRole("heading", { name: "Plan the resource hub" })).toHaveCount(0);
    await expect(page.getByRole("article")).toHaveCount(12);
  }

  await page.reload();
  await expectSavedBoard();
  await server.restart();
  await page.reload();
  await expectSavedBoard();
});

test("rolls back a failed save and allows the same change to be retried", async ({ page }) => {
  await page.route("**/api/board", (route) => route.abort(), { times: 1 });
  await page.getByRole("button", { name: "Add card to Backlog" }).click();
  const add = page.getByRole("dialog", { name: "Add a card" });
  await add.getByRole("textbox", { name: "Title" }).fill("Retry card");
  await add.getByRole("button", { name: "Add card" }).click();

  await expect(page.getByRole("main").getByRole("alert")).toHaveText("The card could not be added.");
  await expect(page.getByRole("heading", { name: "Retry card" })).toHaveCount(0);
  await page.getByRole("button", { name: "Retry save" }).click();
  await expect(page.getByRole("heading", { name: "Retry card" })).toBeVisible();
  await expect(page.getByText("Saving changes…", { exact: true })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Retry card" })).toBeVisible();
});

test("loads the latest board if a second tab has already saved", async ({ page }) => {
  const other = await page.context().newPage();
  await other.goto("/");
  await other.getByRole("button", { name: "Rename Backlog" }).click();
  await other.getByRole("textbox", { name: "Column name" }).fill("Ideas");
  await other.getByRole("button", { name: "Save name" }).click();
  await expect(column(other, "Ideas")).toBeVisible();
  await expect(other.getByText("Saving changes…", { exact: true })).toHaveCount(0);

  await page.getByRole("button", { name: "Rename Backlog" }).click();
  await page.getByRole("textbox", { name: "Column name" }).fill("Stale edit");
  await page.getByRole("button", { name: "Save name" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "The column name could not be saved. The latest board is shown.",
  );
  await expect(column(page, "Ideas")).toBeVisible();
  await expect(column(page, "Stale edit")).toHaveCount(0);
});
