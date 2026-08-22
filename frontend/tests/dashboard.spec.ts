import { expect, test } from "@playwright/test"

test("Dashboard shows the energy hero and stats", async ({ page }) => {
  await page.goto("/dashboard")

  await expect(page.getByText("YOUR ENERGY TODAY")).toBeVisible()
  await expect(page.getByRole("button", { name: "Sell Surplus" })).toBeVisible()
  await expect(page.getByText("Generation vs usage")).toBeVisible()
  await expect(page.getByText("Recent transactions")).toBeVisible()
})
