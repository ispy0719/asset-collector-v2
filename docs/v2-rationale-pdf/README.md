# V2 立项依据 · PDF 生成说明

本目录用于生成《资产盘点扫码器 V2 立项依据》PDF。

## 产物

- `V2立项依据.pdf`：最终交付文件（A4，10 页，矢量图形）
- `V2立项依据.html`：排版预览

## 流程图

四张流程图均由 **Graphviz** 绘制（DOT 源码 → SVG 矢量图），不是截图或手绘：

| 文件 | 内容 |
|---|---|
| `diagrams/fig1-assumptions.dot` | V1 的五个隐含假设与真实场景冲突 |
| `diagrams/fig2-fallback.dot` | 逐行主键兜底流程（核心机制） |
| `diagrams/fig3-scan.dot` | 盘点总流程：先审后扫 |
| `diagrams/fig4-evolution.dot` | 方案演进路线 |

## 重新生成

```powershell
npm install
node build.mjs
& "C:\Program Files\Google\Chrome\Application\chrome.exe" `
  --headless=new --disable-gpu --no-pdf-header-footer `
  --print-to-pdf="V2立项依据.pdf" "V2立项依据.html"
```

依赖：Node.js、`@viz-js/viz`（Graphviz WASM）、Chrome（打印 PDF）、微软雅黑字体。
