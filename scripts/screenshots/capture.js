// Signs up an example user and uploads an example receipt, photographing both. Started by run.sh.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const out = process.argv[2], APP = 'http://localhost:5173', API = 'http://localhost:8002/api/v1';
(async () => {
  const browser = await chromium.launch();
  const receipt = path.join(process.env.UPLOAD_DIR, 'example-receipt.png');
  const paper = await browser.newPage({ viewport: { width: 408, height: 320 }, deviceScaleFactor: 2 });
  await paper.goto(pathToFileURL(path.join(__dirname, 'example-receipt.html')).href);
  await paper.screenshot({ path: receipt });
  // Without an OCR account the app reads a receipt's items from a JSON file beside the picture, so provide one.
  fs.copyFileSync(path.join(__dirname, 'example-receipt.json'), path.join(process.env.UPLOAD_DIR, 'receipt_1.json'));

  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
  await page.goto(APP);
  await page.getByText('Sign up').click();
  await page.fill('#name', 'Robin');
  await page.fill('#email', 'robin@example.com');
  await page.fill('#password', 'example-only-1');
  await page.fill('#confirmPassword', 'example-only-1');
  await page.click('button[type=submit]');
  await page.getByText('Drag and drop your receipt here').waitFor();
  const token = await page.evaluate(() => localStorage.getItem('access_token'));
  const household = await page.request.post(`${API}/households/`, { headers: { Authorization: `Bearer ${token}` }, data: { name: 'Example household' } });
  if ((await household.json()).id !== 1) throw new Error('the web app only uses household 1: start from an empty database');

  await page.setInputFiles('#file-input', receipt);
  await page.getByText('example-receipt.png').waitFor();
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(out, 'upload-receipt.png') });
  await page.getByRole('button', { name: 'Upload Receipt' }).click();
  await page.waitForTimeout(3000);
  await page.reload();
  await page.getByText('Example Grocer').waitFor();
  await page.getByText('Completed').waitFor();
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(out, 'receipts.png') });
  await browser.close();
})().catch(e => { console.error(e.message); process.exit(1); });
