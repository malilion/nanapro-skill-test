# KIRIYA：京都木造抹茶茶屋 · 2.5D 視差捲動網站

![KIRIYA 捲動展示](docs/images/demo.gif)

*從封面捲到最後一個場景（錄自線上網站，播放速度約 1.8 倍）*

這個 repo 有兩樣東西：

1. **KIRIYA 展示網站**：一間虛構的京都山中抹茶茶屋。往下捲動時，5 個場景依序出現，每個場景都由多張 4K 圖層疊成 2.5D 視差效果。
2. **`nano-banana-parallax` Agent Skill**：教 AI Agent 用 Gemini Nano Banana 3 生成透明圖層，做出同類型網站的完整流程與工具。

**線上網站：** https://malilion.github.io/nanapro-skill-test/

---

## 網站導覽

往下捲動時，畫面會依序經過下面 5 個場景：

| | |
| :---: | :---: |
| ![場景 1：Mountain Approach](docs/images/01-cover.webp) | ![場景 2：The Stone Mill Room](docs/images/02-stone-mill.webp) |
| **1. Mountain Approach**：封面，霧中的杉木茶屋與石燈籠 | **2. The Stone Mill Room**：花崗岩石臼研磨碾茶 |
| ![場景 3：Veranda & Spring Water Basin](docs/images/04-veranda.webp) | ![場景 4：Hinoki Counter & Confections](docs/images/05-confections.webp) |
| **3. Veranda & Spring Water Basin**：簷廊、竹筧與石手水缽 | **4. Hinoki Counter & Confections**：檜木吧台與季節和菓子 |
| ![場景 5：Evening Pavilion](docs/images/06-evening.webp) | ![場景過場](docs/images/03-transition.webp) |
| **5. Evening Pavilion**：黃昏點燈的茶屋，附訂位按鈕 | **場景過場**：用木樑圖層（`t1`／`t2-wipe`）做 wipe 轉場 |

### 茶品菜單與訂位

右上角的 **Cultivar Menu** 和 **Reserve** 按鈕會用原生 `<dialog>` 打開彈出視窗。

| Cultivar Menu | Reserve |
| :---: | :---: |
| ![茶品菜單](docs/images/07-menu.webp) | ![訂位表單](docs/images/08-reserve.webp) |

> 訂位表單**沒有後端**，送出後只會在頁面上顯示確認文字，不會真的送出資料。

### 手機版

| 封面 | 最後一個場景 |
| :---: | :---: |
| <img src="docs/images/09-mobile-cover.webp" width="260" alt="手機版封面"> | <img src="docs/images/10-mobile-evening.webp" width="260" alt="手機版最後一個場景"> |

---

## 功能

- **多層視差**：每個場景有 3 張 3840px 寬的 WebP 圖層：`scene`（背景）、`mid`（中景）、`near`（前景）。捲動和移動滑鼠時，各層以不同速度位移，做出景深。
- **場景過場**：場景之間用 `t1-wipe`、`t2-wipe` 兩張木樑圖做左右／上下方向的 wipe 轉場。
- **文字段落**：每個場景搭配一段介紹文字，最後一段有訂位與菜單按鈕。
- **減少動態效果**：系統開啟「減少動態效果」（`prefers-reduced-motion`）時，會關閉視差和位移。觸控裝置也會關閉滑鼠視差。

### 網址參數（除錯／截圖用）

| 參數 | 作用 |
| --- | --- |
| `?p=0.5` | 固定在捲動進度 0 到 1 之間的某個位置 |
| `?screenshot=1` | 截圖模式：關閉滑鼠視差，載入完成後把 `<body>` 的 id 設為 `screenshot-ready` |
| `?reducedMotion=1` | 強制使用減少動態效果 |

例如 `?screenshot=1&p=0.5` 會直接停在場景 3。README 裡的截圖就是用這種方式拍的。

---

## 快速開始

這是純靜態網站，沒有 build 步驟，用任何靜態伺服器都可以：

```bash
python3 -m http.server 8000
```

然後打開 http://localhost:8000/ 。

ES module 需要透過 HTTP 載入，直接用 `file://` 打開 `index.html` 會無法執行。

## 技術棧

- HTML、CSS、原生 JavaScript（ES module），沒有框架、沒有 bundler
- 圖片：4K WebP 圖層（`assets/layers/`）
- 字型：Google Fonts（Cormorant Garamond、Plus Jakarta Sans）

## 目錄結構

```
.
├── index.html                  # 網站主頁（5 個場景、文字段落、兩個 dialog）
├── styles.css                  # 樣式
├── app.js                      # 捲動與滑鼠視差、過場、dialog 邏輯
├── assets/layers/              # 場景圖層 s1–s5（scene/mid/near）與過場圖 t1/t2
├── docs/images/                # README 用的截圖（不會發布到網站）
├── .agents/skills/nano-banana-parallax/
│   ├── SKILL.md                # Agent Skill 說明（Apache-2.0）
│   ├── references/prompt-recipes.md
│   └── scripts/
│       ├── layer_pipeline.mjs  # 4K 圖層生成與處理
│       ├── qa_capture.mjs      # Playwright 截圖與對比度 QA
│       └── package.json        # 依賴：@google/genai、playwright、sharp（Node >= 22）
└── .github/workflows/pages.yml # GitHub Pages 部署
```

---

## 部署（GitHub Pages）

`.github/workflows/pages.yml` 的流程：

1. 把 `index.html`、`app.js`、`styles.css`、`assets/` 複製到 `_site/`，並加上 `.nojekyll`。`.agents/` 和 `docs/` 不會發布到網站。
2. 檢查 `index.html` 引用的本機檔案都存在，而且沒有以 `/` 開頭的絕對路徑，確保網站放在 `/nanapro-skill-test/` 子路徑下也能正常載入。
3. `push` 到 `main` 或手動觸發（`workflow_dispatch`）時部署。Pull request 只跑檢查，不部署。

第一次使用時，要在 GitHub 的 **Settings → Pages → Build and deployment → Source** 選 **GitHub Actions**。

---

## nano-banana-parallax Skill

這個 Skill 說明如何用 Gemini Nano Banana 3 生成的 4K 透明圖層，做出捲動式 2.5D 視差敘事網站，分成規劃、生成、開發到驗證五個階段。完整說明請看 [`SKILL.md`](.agents/skills/nano-banana-parallax/SKILL.md)，提示詞範例在 [`prompt-recipes.md`](.agents/skills/nano-banana-parallax/references/prompt-recipes.md)。

安裝與使用 scripts：

```bash
cd .agents/skills/nano-banana-parallax/scripts
npm install
```

```bash
export GEMINI_API_KEY=...   # 只有 generate 需要，請不要把 key 寫進 repo
```

```bash
node layer_pipeline.mjs --help
```

```bash
node qa_capture.mjs --help
```

`layer_pipeline.mjs` 的子指令：

| 子指令 | 用途 |
| --- | --- |
| `generate` | 用 `@google/genai` 生成 4K 圖片 |
| `export-base` | 匯出不透明的 4K 背景 WebP |
| `clean-rgba` | 清理透明圖層的雜點、防止邊緣溢色，可選擇左右鏡像或切割 |
| `inspect-alpha` | 量測圖層不透明區域的範圍和貼邊情況 |
| `check-contrast` | 依 WCAG 2.1 檢查文字框背後的像素對比度 |

---

## 授權

- `nano-banana-parallax` Skill：Apache-2.0（標示在 `SKILL.md`）。
- 網站本身：未指定授權。
