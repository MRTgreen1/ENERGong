import { expect, test } from "@playwright/test"
import { logInUser } from "./utils/user"

test("Dashboard shows the energy hero and stats", async ({ page }) => {
  await page.goto("/dashboard")

  await expect(page.getByText("YOUR ENERGY TODAY")).toBeVisible()
  await expect(page.getByRole("button", { name: "Sell Surplus" })).toBeVisible()
  await expect(page.getByText("Production vs Usage")).toBeVisible()
  await expect(page.getByText("Recent transactions")).toBeVisible()
})

test.describe("Production vs Usage chart", () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test("renders the chart when energy-history data exists", async ({
    page,
  }) => {
    await logInUser(page, "demo-solar@example.com", "demopassword123")
    await page.goto("/dashboard")

    // The two series render as legend entries and as actual line/area
    // paths in the SVG — check both, not just the legend text.
    await expect(page.getByText("Solar production")).toBeVisible()
    await expect(page.getByText("Household usage")).toBeVisible()
    await expect(page.locator(".recharts-area-curve")).toBeVisible()
    await expect(page.locator(".recharts-line-curve")).toBeVisible()
  })
})
