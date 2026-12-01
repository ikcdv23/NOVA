import { test, expect } from '@playwright/test';
import { Pool } from 'pg';
import { randomUUID } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
const pool = new Pool({
  connectionString: 'postgresql://nova_qa:local_qa_only@127.0.0.1:55439/nova_qa',
});
const id = randomUUID(),
  usedId = randomUUID(),
  mixedId = randomUUID(),
  rateId = randomUUID();
const email = `e2e-${randomUUID()}@example.test`,
  password = 'learning-with-real-project-2026';
let orderId = '';
let otherEmail = '';
test.beforeAll(async () => {
  const make = async (productId: string, name: string, gender: string, condition: string) => {
    await pool.query(
      `INSERT INTO products(id,name,slug,collection,category,gender,sale_condition,price_cents,description,condition,measurements,published) VALUES($1,$2,$3,'vintage','Calzado',$4,$5,5000,'Calzado de prueba para aprendizaje','Nueva con etiquetas','Talla EU 39',true)`,
      [productId, name, `mvp-${productId}`, gender, condition],
    );
    await pool.query('INSERT INTO variants(product_id,size,stock) VALUES($1,$2,3)', [
      productId,
      'EU 39',
    ]);
    await pool.query(
      'INSERT INTO images(id,product_id,sample_url,alt,position) VALUES($1,$2,$3,$4,0)',
      [randomUUID(), productId, '/images/shirt.png', name],
    );
  };
  await make(id, 'Calzado mujer QA', 'FEMALE', 'NEW');
  await make(usedId, 'Calzado usado QA', 'MIX', 'USED');
  await make(mixedId, 'Calzado unisex QA', 'MIX', 'NEW');
  await pool.query(
    `INSERT INTO shipping_rates(id,zone,country,postal_prefixes,price_cents,approved) VALUES($1,'Alemania (prueba local)','DE','{}',900,true)`,
    [rateId],
  );
});
test.afterAll(async () => {
  await pool.query(
    'DELETE FROM orders WHERE customer_id IN (SELECT id FROM customers WHERE email=$1)',
    [email],
  );
  await pool.query('DELETE FROM customers WHERE email=ANY($1::text[])', [[email, otherEmail]]);
  await pool.query('DELETE FROM products WHERE id=ANY($1::uuid[])', [[id, usedId, mixedId]]);
  await pool.query('DELETE FROM shipping_rates WHERE id=$1', [rateId]);
  await pool.end();
});
test('comprador: registro, compra simulada, privacidad, preparación y seguimiento', async ({
  page,
  browser,
}) => {
  test.setTimeout(240000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/catalogo?gender=FEMALE&category=Calzado');
  await expect(page.getByRole('heading', { name: 'Calzado mujer QA' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Calzado unisex QA' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Calzado usado QA' })).toHaveCount(0);
  await page.goto(`/producto/mvp-${usedId}`);
  await expect(page.getByRole('heading', { name: 'No está disponible' })).toBeVisible();
  await page.goto('/cuenta/registro');
  await page.getByLabel('Nombre', { exact: true }).fill('Compradora de pruebas');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña').fill(password);
  await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
  await expect(page.locator('.login-form [role="status"]')).toContainText('enlace');
  let verificationUrl = '';
  await expect
    .poll(async () => {
      try {
        const messages = (await readFile('.qa/mailbox.jsonl', 'utf8'))
          .trim()
          .split('\n')
          .map((l) => JSON.parse(l));
        verificationUrl =
          messages
            .filter((m) => m.to === email)
            .at(-1)
            ?.text.match(/https?:\/\/\S+/)?.[0] ?? '';
        return verificationUrl;
      } catch {
        return '';
      }
    })
    .not.toBe('');
  await page.goto(verificationUrl);
  await page.goto('/cuenta/acceso');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña').fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(/\/cuenta$/);
  await page.goto(`/producto/mvp-${id}`);
  await page.getByRole('button', { name: /Añadir a mi selección/ }).click();
  await page.getByRole('link', { name: /Ver mi selección/ }).click();
  await page.getByLabel('Nombre completo').fill('Compradora de pruebas');
  await page.getByLabel('Dirección', { exact: true }).fill('Calle de prueba 1');
  await page.getByLabel('Localidad').fill('Berlín');
  await page.getByLabel('Código postal').fill('10115');
  await page.getByLabel('País', { exact: true }).selectOption('DE');
  await page.getByRole('button', { name: 'Calcular envío y total' }).click();
  await expect(page.locator('.order-totals')).toContainText('59,00');
  await page.getByRole('button', { name: 'Continuar al pago de prueba' }).click();
  await expect(page).toHaveURL(/\/cuenta\/pedidos\//);
  orderId = page.url().split('/').at(-1)!;
  await expect(page.getByText('Pendiente de pago', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Simular rechazo' }).click();
  await expect(page.getByText(/Pago: Rechazado/)).toBeVisible();
  await page.getByRole('button', { name: 'Simular pago aprobado' }).click();
  await expect(page.getByText('Pagado', { exact: true })).toBeVisible();
  await expect
    .poll(async () =>
      Number(
        (await pool.query('SELECT stock FROM variants WHERE product_id=$1', [id])).rows[0].stock,
      ),
    )
    .toBe(2);
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: '.qa/buyer-order-desktop.png', fullPage: true });
  const other = await browser.newContext({
    baseURL: process.env.QA_URL ?? 'http://localhost:3001',
  });
  const otherPage = await other.newPage();
  await otherPage.goto(`/cuenta/pedidos/${orderId}`);
  await expect(otherPage).toHaveURL(/cuenta\/acceso/);
  // A second authenticated customer cannot read somebody else's order.
  otherEmail = `other-${randomUUID()}@example.test`;
  const signup = await other.request.post('/api/auth/sign-up/email', {
    data: { name: 'Otra persona', email: otherEmail, password },
  });
  expect(signup.ok()).toBe(true);
  await pool.query('UPDATE customers SET "emailVerified"=true WHERE email=$1', [otherEmail]);
  const secondLogin = await other.request.post('/api/auth/sign-in/email', {
    data: { email: otherEmail, password },
  });
  expect(secondLogin.ok()).toBe(true);
  await otherPage.goto(`/cuenta/pedidos/${orderId}`);
  // Next puede devolver 200 en respuestas ya transmitidas: verificamos la ausencia de datos privados.
  await expect(otherPage.getByRole('heading', { name: 'No está disponible' })).toBeVisible();
  await expect(otherPage.getByText('Calzado mujer QA', { exact: true })).toHaveCount(0);
  await pool.query('DELETE FROM customers WHERE email=$1', [otherEmail]);
  await other.close();
  const owner = await browser.newContext({
    baseURL: process.env.QA_URL ?? 'http://localhost:3001',
  });
  const ownerPage = await owner.newPage();
  await ownerPage.goto('/admin/login');
  await ownerPage.getByLabel('Correo electrónico').fill('admin@nova.test');
  await ownerPage.getByLabel('Contraseña').fill('NOVA-local-test-only-284!');
  await ownerPage.getByRole('button', { name: /Entrar al panel/ }).click();
  await ownerPage.getByRole('link', { name: 'Pedidos', exact: true }).click();
  await ownerPage.getByRole('link', { name: new RegExp(orderId.slice(0, 8)) }).click();
  await ownerPage.getByRole('button', { name: 'Empezar preparación' }).click();
  await expect(ownerPage.getByText('En preparación', { exact: true })).toBeVisible();
  await ownerPage.getByLabel('Transportista', { exact: true }).fill('Transportista de pruebas');
  await ownerPage.getByLabel('Número de seguimiento').fill('QA-123');
  await ownerPage.getByLabel('Enlace de seguimiento').fill('https://example.com/tracking/QA-123');
  await ownerPage.getByLabel('Enviar también el seguimiento por correo').check();
  await ownerPage.getByRole('button', { name: 'Registrar envío' }).click();
  await expect(ownerPage.getByText('Enviado', { exact: true }).first()).toBeVisible();
  await ownerPage.evaluate(() => scrollTo(0, 0));
  await ownerPage.screenshot({ path: '.qa/admin-order-desktop.png', fullPage: true });
  const snapshot = (html: string) =>
    html
      .replace('<head>', '<head><base href="http://localhost:3001/">')
      .replace(/<script[\s\S]*?<\/script>/gi, '');
  await writeFile('.qa/admin-order.html', snapshot(await ownerPage.content()));
  await ownerPage.setViewportSize({ width: 390, height: 844 });
  await ownerPage.screenshot({ path: '.qa/admin-order-mobile.png', fullPage: true });
  expect(await ownerPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
    true,
  );
  await page.reload();
  await expect(page.getByRole('link', { name: 'Seguir el envío ↗' })).toHaveAttribute(
    'href',
    'https://example.com/tracking/QA-123',
  );
  await writeFile('.qa/buyer-order.html', snapshot(await page.content()));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: '.qa/buyer-order-mobile.png', fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await owner.close();
  expect(errors).toEqual([]);
});
