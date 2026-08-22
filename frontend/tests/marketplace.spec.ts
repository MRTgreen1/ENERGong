import { expect, test } from "@playwright/test"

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
