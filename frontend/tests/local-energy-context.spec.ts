import { expect, test } from "@playwright/test"
import { logInUser } from "./utils/user"

test.use({ storageState: { cookies: [], origins: [] } })

test("My Energy shows the local community energy context for a known postcode", async ({
  page,
}) => {
  await logInUser(page, "demo-solar@example.com", "demopassword123")
  await page.goto("/my-energy")

  await expect(page.getByText("Local Energy Context")).toBeVisible()
  await expect(page.getByText("Postcode 2500")).toBeVisible()
  await expect(page.getByText(/2021\/22 community energy data/)).toBeVisible()
})
