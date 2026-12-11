import { expect, test, type BrowserContext, type Page } from "@playwright/test";

const origin = "http://localhost:3101";
const headers = { Origin: origin };
const staff = {
  name: "Rani Pengujian",
  email: "rani@ruangcuci.test",
  password: "Ruang-cuci-test-123!",
};

let storageState: Awaited<ReturnType<BrowserContext["storageState"]>>;

test.describe.configure({ mode: "serial" });

async function openAsStaff(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(staff.email);
  await page.getByLabel("Kata sandi", { exact: true }).fill(staff.password);
  await page.getByRole("button", { name: "Masuk ke dashboard" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test("anonymous visitors are redirected and protected APIs answer JSON 401", async ({
  page,
  request,
}) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login$/);
  for (const url of [
    "/api/orders",
    "/api/customers",
    "/api/services",
    "/api/outlet",
  ]) {
    const response = await request.get(url);
    expect(response.status()).toBe(401);
    expect(await response.json()).toEqual({
      error: { code: "UNAUTHORIZED", message: "Sign in to continue." },
    });
  }
});

test("the first staff account can sign up and later signups are blocked", async ({
  page,
  request,
}) => {
  await page.goto("/sign-up");
  if (page.url().endsWith("/login")) {
    await openAsStaff(page);
  } else {
    await page.getByLabel("Nama staff").fill(staff.name);
    await page.getByLabel("Email").fill(staff.email);
    await page.getByLabel("Kata sandi", { exact: true }).fill(staff.password);
    await page.getByLabel("Ulangi sandi").fill(staff.password);
    await page.getByRole("button", { name: "Buat akun & masuk" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
  }
  await expect(
    page.getByRole("heading", { name: "Cucian masuk hari ini" }),
  ).toBeVisible();
  storageState = await page.context().storageState();

  const blocked = await request.post("/api/auth/sign-up/email", {
    headers,
    data: {
      name: "Penyusup",
      email: "penyusup@ruangcuci.test",
      password: "Rahasia-test-123!",
    },
  });
  expect(blocked.status()).toBe(400);
  expect(JSON.stringify(await blocked.json())).toContain(
    "Akun staff sudah ada",
  );
});

test("staff records an order, collects payment, tracks it publicly, and sees history", async ({
  browser,
}) => {
  const context = await browser.newContext({ storageState });
  const page = await context.newPage();
  await page.goto("/cucian-baru");
  await expect(
    page.getByRole("heading", { name: "Catat cucian baru" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Pelanggan baru" }).click();
  await page.getByLabel("Nama pelanggan").fill("Sari Pengujian");
  await page.getByLabel("Nomor HP").fill("0812-3456-7890");
  await page.getByLabel("Alamat (opsional)").fill("Jl. Uji Coba No. 1");
  await page
    .getByRole("button", { name: "Tambahkan & pilih pelanggan ini" })
    .click();
  await expect(
    page.getByRole("complementary", { name: "Ringkasan pesanan" }),
  ).toContainText("Sari Pengujian");

  await page.getByRole("button", { name: "Simpan & buat invoice" }).click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("heading", { name: "Pesanan berhasil dicatat" }),
  ).toBeVisible();
  const dialogText = await dialog.innerText();
  const orderCode = dialogText.match(/LDY-\d{6}-\d{3}/)?.[0];
  const invoiceNumber = dialogText.match(/INV-\d{6}-\d{3}/)?.[0];
  expect(orderCode).toBeTruthy();
  expect(invoiceNumber).toBeTruthy();

  await dialog.getByRole("link", { name: "Lihat detail pesanan" }).click();
  await expect(page).toHaveURL(/\/pesanan\/[0-9a-f-]+$/);
  const orderUrl = page.url();
  const orderId = orderUrl.split("/").at(-1)!;
  await expect(
    page.getByRole("heading", { name: `Pesanan ${orderCode}` }),
  ).toBeVisible();
  await expect(
    page.getByRole("complementary", { name: "Invoice pesanan" }),
  ).toContainText("Belum lunas");

  await page.getByRole("button", { name: "Tandai lunas" }).click();
  await page.getByRole("heading", { name: "Tandai invoice lunas" }).waitFor();
  await page.getByRole("dialog").locator("select").selectOption("transfer");
  await page.getByRole("button", { name: "Simpan pembayaran" }).click();
  await expect(
    page.getByRole("complementary", { name: "Invoice pesanan" }),
  ).toContainText("Lunas · Transfer");

  for (const [action, status] of [
    ["Mulai cuci", "Dicuci"],
    ["Ke setrika", "Disetrika"],
    ["Siap diambil", "Siap diambil"],
    ["Sudah diambil", "Sudah diambil"],
  ] as const) {
    await page.getByRole("button", { name: action }).click();
    await expect(
      page
        .getByRole("status")
        .filter({ hasText: /Status diperbarui|sudah diambil/ }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: `Pesanan ${orderCode}` }),
    ).toBeVisible();
    if (status !== "Sudah diambil") {
      await expect(
        page.getByText(status, { exact: true }).first(),
      ).toBeVisible();
    }
  }

  const publicContext = await browser.newContext();
  const publicPage = await publicContext.newPage();
  await publicPage.goto(`/lacak?code=${orderCode}`);
  await publicPage.getByLabel("Nomor HP").fill("0812-3456-7890");
  await publicPage.getByRole("button", { name: "Lacak cucian" }).click();
  await expect(
    publicPage.getByRole("heading", { name: /Halo, Sari/ }),
  ).toBeVisible();
  await expect(publicPage.getByText("Lunas · Transfer")).toBeVisible();
  await expect(
    publicPage.getByText(`INV-${orderCode!.slice(4)}`),
  ).toBeVisible();
  await publicContext.close();

  await page.goto("/laporan?periode=7h");
  await expect(
    page.getByRole("heading", { name: "Riwayat & laporan" }),
  ).toBeVisible();
  await expect(page.getByText(orderCode!).first()).toBeVisible();
  const csv = await context.request.get("/api/reports/export?periode=7h");
  expect(csv.status()).toBe(200);
  expect(csv.headers()["content-type"]).toContain("text/csv");
  expect(await csv.text()).toContain(orderCode!);

  await page.goto(`/invoice/${orderId}`);
  await expect(page.getByRole("heading", { name: "Ruang Cuci" })).toBeVisible();
  await expect(page.getByText(invoiceNumber!)).toBeVisible();

  await page.goto("/dashboard");
  await expect(page.getByText(orderCode!)).toHaveCount(0);
  const earnings = page.getByRole("region", {
    name: "Pendapatan per layanan",
  });
  await expect(earnings).toBeVisible();
  await expect(earnings.getByText("Cuci Kering Setrika").first()).toBeVisible();
  await expect(
    earnings.getByRole("img", {
      name: /Grafik garis pendapatan per layanan/,
    }),
  ).toBeVisible();
  await context.close();
});

test("customer data, outlet settings, tracking errors, and origin checks work", async ({
  browser,
}) => {
  const context = await browser.newContext({ storageState });
  const page = await context.newPage();

  await page.goto("/pelanggan");
  await page.getByRole("button", { name: "Tambah pelanggan" }).click();
  await page.getByLabel("Nama pelanggan").fill("Budi Pengujian");
  await page.getByLabel("Nomor HP").fill("0813-9876-5432");
  await page.getByRole("button", { name: "Simpan pelanggan" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Budi Pengujian ditambahkan" }),
  ).toBeVisible();

  await page.goto("/layanan");
  await page
    .getByRole("switch", { name: /Nonaktifkan Cuci Kering Setrika/ })
    .click();
  await expect(
    page.getByRole("status").filter({ hasText: "dinonaktifkan" }),
  ).toBeVisible();
  await page
    .getByRole("switch", { name: /Aktifkan Cuci Kering Setrika/ })
    .click();
  await expect(
    page.getByRole("status").filter({ hasText: "diaktifkan" }),
  ).toBeVisible();

  await page.goto("/pengaturan");
  await page.getByLabel("Nama outlet").fill("Ruang Cuci Uji");
  await page.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Pengaturan outlet disimpan" }),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Nama outlet")).toHaveValue("Ruang Cuci Uji");

  const missing = await context.request.post("/api/track", {
    headers,
    data: { code: "LDY-000000-000", phone: "081200000000" },
  });
  expect(missing.status()).toBe(404);
  expect((await missing.json()).error.code).toBe("NOT_FOUND");

  const forbiddenOrigin = await context.request.post("/api/customers", {
    headers: { Origin: "https://untrusted.example" },
    data: { name: "Nope", phone: "081200000000" },
  });
  expect(forbiddenOrigin.status()).toBe(403);

  await context.close();
});
