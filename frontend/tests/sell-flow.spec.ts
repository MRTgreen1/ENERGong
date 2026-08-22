import { expect, test } from "@playwright/test"

test("Sell flow validates price against the allowed range", async ({
  page,
}) => {
  await page.goto("/marketplace")
  await page.getByRole("button", { name: "Sell energy" }).click()

  await page.getByLabel("Amount (kWh)").fill("5")

  await page.getByLabel("Price per kWh").fill("5")
  await expect(page.getByText("Price exceeds allowed range")).toBeVisible()

  await page.getByLabel("Price per kWh").fill("0.1")
  await expect(page.getByText("Price within allowed range")).toBeVisible()
})
