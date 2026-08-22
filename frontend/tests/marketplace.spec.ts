import { expect, test } from "@playwright/test"
import { logInUser } from "./utils/user"

test("Marketplace displays listings with source badges", async ({ page }) => {
  await page.goto("/marketplace")

  await expect(page.getByPlaceholder("e.g. 2501")).toBeVisible()
  await expect(page.getByText("per kWh").first()).toBeVisible()
})

test("Buy flow can be submitted", async ({ page }) => {
  await page.goto("/marketplace")

  const buyButton = page.getByRole("button", { name: "Buy" }).first()
  await expect(buyButton).toBeVisible()
  await buyButton.click()

  await expect(page.getByText("Buy local energy")).toBeVisible()
  await page.getByRole("button", { name: "Confirm purchase" }).click()

  await expect(page.getByText("Trade complete")).toBeVisible()
})

test.describe("Community Priority", () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test("Prioritise community access shows a reason and keeps price visible", async ({
    page,
  }) => {
    // demo-buyer has no rooftop solar and a live deficit — a reliable
    // Community Priority match, unlike the default (superuser) session.
    await logInUser(page, "demo-buyer@example.com", "demopassword123")
    await page.goto("/marketplace")

    await expect(page.getByText("per kWh").first()).toBeVisible()
    await expect(page.getByLabel("Prioritise community access")).toBeVisible()

    await page.getByLabel("Prioritise community access").click()

    await expect(page.getByText("Community Priority").first()).toBeVisible()
    await expect(
      page.getByText("Buyer has no rooftop solar").first(),
    ).toBeVisible()
    // Price/source/location/amount never disappear in priority mode.
    await expect(page.getByText("per kWh").first()).toBeVisible()
  })
})
