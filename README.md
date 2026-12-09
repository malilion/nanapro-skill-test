# nanapro-skill-test

KIRIYA 京都木造抹茶茶屋的捲動式 2.5D 視差（parallax）展示網站，以及用來製作這類網站的 Agent Skill `nano-banana-parallax`。

## 線上網站

https://malilion.github.io/nanapro-skill-test/

（PR 合併到 `main` 後，GitHub Actions 部署完成才會上線。）

## 網站內容

- **5 個場景的捲動故事**：Mountain Approach（封面）→ The Stone Mill Room → Veranda & Spring Water Basin → Hinoki Counter & Confections → Evening Pavilion。
- **多層 2.5D 視差**：每個場景由 3 張 4K（3840px 寬）WebP 圖層組成：`scene`（背景）、`mid`（中景）、`near`（前景）。前景和中景會隨捲動、滑鼠移動以不同速度位移。
- **場景過場**：場景之間用 `t1-wipe`、`t2-wipe` 兩張圖做左右／上下方向的 wipe 轉場。
- **文字段落（beat cards）**：每個場景配一段介紹文字，最後一段有訂位與菜單按鈕。
- **彈出視窗**：`Cultivar Menu`（茶品與和菓子菜單）和 `Reserve`（訂位表單），使用原生 `<dialog>`。訂位表單**沒有後端**，送出後只會在頁面上顯示確認文字。
- **無障礙**：系統開啟「減少動態效果」（`prefers-reduced-motion`）時，會關閉視差和位移效果。觸控裝置也會關閉滑鼠視差。

### 網址參數（除錯／截圖用）

| 參數 | 作用 |
| --- | --- |
| `?p=0.5` | 固定在捲動進度 0 到 1 之間的某個位置 |
| `?screenshot=1` | 截圖模式：關閉滑鼠視差，載入完成後在 `<body>` 加上 `screenshot-ready` |
| `?reducedMotion=1` | 強制使用減少動態效果 |

## 技術棧

- 純靜態網站：HTML、CSS、原生 JavaScript（ES module）
- 圖片：4K WebP 圖層（`assets/layers/`）
- 字型：Google Fonts（Cormorant Garamond、Plus Jakarta Sans）
- 沒有 bundler，也沒有 build 步驟

## 目錄結構

```
.
├── index.html                  # 網站主頁（5 個場景、文字段落、兩個 dialog）
├── styles.css                  # 樣式
├── app.js                      # 捲動與滑鼠視差、過場、dialog 邏輯
├── assets/layers/              # 場景圖層 s1–s5（scene/mid/near）與過場圖 t1/t2
├── .agents/skills/nano-banana-parallax/
│   ├── SKILL.md                # Agent Skill 說明（Apache-2.0）
│   ├── references/prompt-recipes.md
│   └── scripts/
│       ├── layer_pipeline.mjs  # 4K 圖層生成與處理
│       ├── qa_capture.mjs      # Playwright 截圖與對比度 QA
│       └── package.json        # 依賴：@google/genai、playwright、sharp（Node >= 22）
└── .github/workflows/pages.yml # GitHub Pages 部署
```

## 本機執行

這是純靜態網站，用任何靜態伺服器都可以：

```bash
python3 -m http.server 8000
# 打開 http://localhost:8000/
```

ES module 需要透過 HTTP 載入，請不要直接用 `file://` 開 `index.html`。

## 部署（GitHub Pages）

`.github/workflows/pages.yml` 會：

1. 把 `index.html`、`app.js`、`styles.css`、`assets/` 複製到 `_site/`，並加上 `.nojekyll`（`.agents/` 裡的 skill 不會發布到網站）。
2. 檢查 `index.html` 引用的本機檔案都存在，而且沒有以 `/` 開頭的絕對路徑，確保網站放在 `/nanapro-skill-test/` 子路徑下也能正常載入。
3. 在 `push` 到 `main` 或手動觸發（`workflow_dispatch`）時，部署到 GitHub Pages。Pull request 只會跑檢查，不會部署。

網站裡的路徑都是相對路徑（`./assets/...`），所以不需要另外設定 base 路徑。

GitHub 設定：Settings → Pages → Build and deployment → Source 選 **GitHub Actions**。

## nano-banana-parallax Skill

這個 Skill 說明如何用 Gemini Nano Banana 3 生成的 4K 透明圖層，做出捲動式 2.5D 視差敘事網站，包含從規劃、生成、開發到驗證的五階段流程。細節請看 [`.agents/skills/nano-banana-parallax/SKILL.md`](.agents/skills/nano-banana-parallax/SKILL.md)。

使用 scripts 前：

```bash
cd .agents/skills/nano-banana-parallax/scripts
npm install
export GEMINI_API_KEY=...   # 只有 generate 需要，請不要把 key 寫進 repo
node layer_pipeline.mjs --help
node qa_capture.mjs --help
```

`layer_pipeline.mjs` 的子指令：`generate`、`export-base`、`clean-rgba`、`inspect-alpha`、`check-contrast`。

## 授權

- `nano-banana-parallax` Skill 在 `SKILL.md` 標示為 Apache-2.0。
- 網站本身的授權：未指定。
