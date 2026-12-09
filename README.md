# KIRIYA：京都木造抹茶茶屋 · 2.5D 視差捲動網站

![KIRIYA 捲動展示](docs/images/demo.gif)

這個 repo 有兩樣東西：

1. **KIRIYA 展示網站**：一間虛構的京都山中抹茶茶屋。往下捲動時，5 個場景依序出現，每個場景都由多張 4K 圖層疊成 2.5D 視差效果。
2. **`nano-banana-parallax` Agent Skill**：教 AI Agent 用 Gemini Nano Banana 3 生成透明圖層，做出同類型網站的流程與工具。

**線上網站：** https://malilion.github.io/nanapro-skill-test/

## 網站導覽

| | |
| :---: | :---: |
| ![場景 1](docs/images/01-cover.webp) | ![場景 2](docs/images/02-stone-mill.webp) |
| **1. Mountain Approach** | **2. The Stone Mill Room** |
| ![場景 3](docs/images/04-veranda.webp) | ![場景 4](docs/images/05-confections.webp) |
| **3. Veranda & Spring Water Basin** | **4. Hinoki Counter & Confections** |
| ![場景 5](docs/images/06-evening.webp) | ![訂位表單](docs/images/08-reserve.webp) |
| **5. Evening Pavilion** | **訂位表單**（沒有後端，只會顯示確認文字） |

每個場景有背景、中景、前景 3 張圖層，捲動和移動滑鼠時以不同速度位移。系統開啟「減少動態效果」時會關閉視差。

## 本機執行

純靜態網站，沒有 build 步驟：

```bash
python3 -m http.server 8000
```

然後打開 http://localhost:8000/ 。請不要直接用 `file://` 打開 `index.html`，ES module 會無法載入。

推送到 `main` 後，GitHub Actions 會自動部署到 GitHub Pages（`.github/workflows/pages.yml`）。

## nano-banana-parallax Skill

完整說明請看 [`SKILL.md`](.agents/skills/nano-banana-parallax/SKILL.md)。使用 scripts：

```bash
cd .agents/skills/nano-banana-parallax/scripts
npm install
```

```bash
export GEMINI_API_KEY=...   # 只有生成圖片需要，請不要把 key 寫進 repo
```

```bash
node layer_pipeline.mjs --help
```

## 授權

- `nano-banana-parallax` Skill：Apache-2.0。
- 網站本身：未指定授權。
