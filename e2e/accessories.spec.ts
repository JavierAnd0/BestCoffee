import { test, expect } from "@playwright/test";

test.describe("Accesorios dentro del catálogo unificado", () => {
  test("1. /accesorios redirige al catálogo con la pestaña de accesorios", async ({ page }) => {
    const res = await page.goto("/accesorios");
    expect(res?.status()).toBe(200);
    await expect(page).toHaveURL(/\/catalogo\?categoria=accesorios/);

    await expect(page.locator("h1")).toContainText("Accesorios");
    await expect(page.locator("main")).toContainText("Molino Manual Conical Burr");
    await expect(page.locator("main")).toContainText("Tetera Cuello de Cisne");
    await expect(page.locator("main")).toContainText("Taza Cerámica Artesanal");
  });

  test("2. La pestaña de accesorios no mezcla cafés", async ({ page }) => {
    await page.goto("/catalogo?categoria=accesorios");
    await expect(page.locator("main")).toContainText("Molino Manual Conical Burr");
    await expect(page.locator("main")).not.toContainText("Mezcla del alba");

    // La escala de tueste no aplica a los accesorios.
    await expect(page.getByLabel(/^Tueste /)).toHaveCount(0);
  });

  test("3. Ficha de detalle de un accesorio (/p/molino-manual-precision) adaptada para equipo", async ({
    page,
  }) => {
    await page.goto("/p/molino-manual-precision");
    await expect(page.locator("h1")).toContainText("Molino Manual Conical Burr");

    // La ficha de accesorio NO debe mostrar nivel de tueste de café
    await expect(page.locator("body")).not.toContainText(/Tueste \d\/9/i);

    // Debe mostrar la etiqueta de Accesorio y garantía oficial
    await expect(page.locator("body")).toContainText(/Accesorio de Barismo|Accesorio/i);
    await expect(page.locator("body")).toContainText(/Garantía oficial de 1 año/i);

    // Permite agregar al carrito directamente
    const addBtn = page.getByRole("button", { name: /Agregar al carrito/i });
    await expect(addBtn).toBeVisible();
    await addBtn.click();

    // Abre el drawer con el accesorio agregado
    const drawerTitle = page.getByRole("heading", { name: /Tu carrito/i });
    await expect(drawerTitle).toBeVisible();
    await expect(page.locator("body")).toContainText("Molino Manual Conical Burr");
  });

  test("4. El catálogo reúne cafés y accesorios en pestañas, con los cafés primero", async ({ page }) => {
    await page.goto("/catalogo");

    const tabs = page.getByRole("navigation", { name: "Secciones del catálogo" });
    await expect(tabs.getByRole("link", { name: "Todo" })).toBeVisible();
    await expect(tabs.getByRole("link", { name: "Cafés" })).toBeVisible();

    // Con el orden por defecto, el primer producto es un café, no un accesorio.
    await expect(page.locator('main a[href^="/p/"]').first()).not.toContainText(/Molino|Tetera|Taza/);

    await tabs.getByRole("link", { name: "Accesorios" }).click();
    await expect(page).toHaveURL(/categoria=accesorios/);
    await expect(page.locator("main")).toContainText("Molino Manual Conical Burr");
  });

  test("5. Cabecera y footer ya no enlazan a /accesorios ni a /colecciones", async ({ page }) => {
    await page.goto("/catalogo");
    await expect(page.locator('header a[href="/accesorios"], footer a[href="/accesorios"]')).toHaveCount(0);
    await expect(page.locator('header a[href="/colecciones"], footer a[href="/colecciones"]')).toHaveCount(0);

    await page.goto("/colecciones");
    await expect(page).toHaveURL(/\/catalogo$/);
  });
});
