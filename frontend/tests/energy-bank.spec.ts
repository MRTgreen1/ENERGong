import { expect, test } from "@playwright/test"

test("A request can be submitted and a reviewer sees it in the queue", async ({
  page,
}) => {
  await page.goto("/energy-bank")

  await page.getByRole("button", { name: "Request support" }).click()
  await page.getByLabel("Amount (kWh)").fill("3")
  await page.getByLabel("Purpose").fill("Household electricity")
  await page.getByRole("button", { name: "Submit request" }).click()

  const dialog = page.getByRole("dialog")
  await expect(dialog.getByText("Request submitted")).toBeVisible()
  await expect(dialog.getByText(/Request #/)).toBeVisible()
  await page.getByRole("button", { name: "Done" }).click()

  // The logged-in superuser is also treated as a reviewer.
  await expect(page.getByRole("tab", { name: "Review queue" })).toBeVisible()
  await expect(page.getByText("Household electricity").first()).toBeVisible()
})
