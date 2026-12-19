// With Website running locally, run WEBSITE_PORT=3000 node --test scripts/__tests__/lighthouse-pilot.test.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";

const { chromium } = createRequire(new URL("../../apps/product/package.json", import.meta.url))(
  "@playwright/test"
);
const path = "/zh-TW/dev/mock-preview/lighthouse";
const questions = [
  {
    id: 42,
    question_text: "你的角色",
    options: [
      { id: 19, option_text: "其他" },
      { id: 11, option_text: "Mentor／導師" },
    ],
  },
  { id: 26, question_text: "Email" },
  { id: 35, question_text: "你的名字或品牌" },
];

test("燈塔試用依站台分流，問卷排序變更仍能送出，選項缺漏時保留輸入", async (t) => {
  const response = await fetch(`http://127.0.0.1:${process.env.WEBSITE_PORT || 3000}${path}`);
  assert.equal(response.status, 200);
  const html = await response.text();
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || undefined });
  t.after(() => browser.close());
  for (const [host, base] of [
    [
      "dev.daodao.so",
      "https://server-dev.daodao.so/api/v1/surveys/public/9a847a33-871a-406b-beba-e9a47c69cda1",
    ],
    [
      "daodao.so",
      "https://server.daodao.so/api/v1/surveys/public/960b9b13-4745-4a30-bdeb-b1aebe1356b0",
    ],
  ]) {
    const page = await browser.newPage({
      viewport: host === "daodao.so" ? { width: 1440, height: 900 } : { width: 390, height: 844 },
    });
    page.setDefaultTimeout(5000);
    const posts = [];
    let missing = true;
    // Serve local HTML under each hostname. Never forward a request to a live service.
    await page.route("**/*", (route) => {
      const req = route.request();
      if (req.isNavigationRequest()) return route.fulfill({ body: html, contentType: "text/html" });
      if (req.url() === base)
        return route.fulfill({
          json: {
            data: {
              questions: missing
                ? [
                    { ...questions[0], options: questions[0].options.slice(1) },
                    ...questions.slice(1),
                  ]
                : questions,
            },
          },
        });
      if (req.url() === `${base}/responses` && req.method() === "POST") {
        posts.push(req.postDataJSON());
        return route.fulfill({ status: 201, json: { success: true } });
      }
      return route.abort();
    });
    await page.goto(`https://${host}${path}#pilot`);
    const submit = page.locator("#pilot-form button");
    await page.fill("#f-name", " 測試 Test ");
    await page.fill("#f-email", "QA@example.org");
    assert.equal(
      await page.locator("#pilot-form").evaluate((form) => form.scrollWidth <= form.clientWidth),
      true
    );
    await submit.click();
    await page.getByText("請至少選擇一個角色。").waitFor();
    await page.locator("[name=role]").first().check();
    await page.locator("[name=role]").last().check();
    await submit.click();
    await page.getByText(/送出失敗/).waitFor();
    assert.equal(posts.length, 0);
    missing = false;
    await submit.click();
    await page.getByText(/已收到你的申請/).waitFor();
    assert.deepEqual(posts, [
      {
        answers: [
          { question_id: 35, answer_text: "測試 Test" },
          { question_id: 26, answer_text: "QA@example.org" },
          { question_id: 42, selected_option_ids: [11, 19] },
        ],
      },
    ]);
    assert.equal(await page.inputValue("#f-email"), "");
    await page.close();
  }
});
