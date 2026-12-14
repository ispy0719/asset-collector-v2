# 二维码主键审查闭环 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让用户在设置页配置二维码主键时立即看到完整审查结果，并在真机真实点击验证通过。

**Architecture:** 扩展现有 `buildPrimaryKeyPlan` 返回结构化审查数据（摘要、逐主键统计、按行聚合问题、第二主键组作用域），设置页 `settings.uvue` 只负责渲染和交互。保持扫码匹配、报告导出、打印标签端不变。

**Tech Stack:** uni-app x / UTS / UVUE / Vitest / Node.js 静态检查 / Python APK 构建脚本。

**Spec:** `docs/superpowers/specs/2026-12-14-primary-key-audit-design.md`

## Global Constraints

- 主键候选 = 导入表格字段 ∩ 二维码实际字段；不限制 4 个。
- 空值和仅空格不合格；比较时去首尾空格、内部空格保留；大小写不转换；不豁免财政编号/资产编号。
- 第二主键组只审查第一主键有问题的行。
- 问题按行聚合：一行一条，所有问题项横向排列；全部展示，不截断前 20 条。
- 不新增 `.uts` / `.uvue` 源文件，保持静态检查 39 / 13 规模。
- 真机验收必须真实点击并记录状态变化；页面能打开不算通过。

## Review Focus

- 仅空格值：必须按空值处理，不能当唯一值 → Task 1 单测 `only spaces counts as empty`。
- 去首尾空格后重复：必须判定为重复 → Task 1 单测 `duplicates after trimming`。
- 大小写不同：必须不算重复 → Task 1 单测 `case differences are not duplicates`。
- 第二主键组作用域：必须只包含第一主键有问题的行 → Task 1 单测 `second key only audits problem rows`。
- 全部主键不可用：必须进入 `excludedRows` 且摘要显示不可盘点行数 → Task 1 单测 `all keys unavailable`。

---

### Task 1: 扩展主键审查数据层

**Files:**
- Modify: `asset-collector/core/primary-key-plan.uts`
- Test: `tests/primary-key-plan.test.ts`

**Interfaces:**
- Consumes: `ImportedAsset` from `core/importer.uts`（现有）
- Produces: `PrimaryKeyPlan` 新增 `totalRows`、`perKey`、`problemRows`、`summary`；现有 `fields` / `rows` / `excludedRows` / `coveredCounts` 保持兼容。

- [ ] **Step 1: 写失败测试**  
  在 `tests/primary-key-plan.test.ts` 增加 9 个 `it`：`counts empty values`、`only spaces counts as empty`、`groups duplicate rows`、`duplicates after trimming`、`case differences are not duplicates`、`multi-key fallback per row`、`second key only audits problem rows`、`all keys unavailable`、`aggregates issues by row`。断言新增字段的具体数值与行号。

- [ ] **Step 2: 运行测试确认失败**  
  Run: `npx vitest run tests/primary-key-plan.test.ts`  
  Expected: FAIL，提示新字段不存在或值不符。

- [ ] **Step 3: 扩展类型与算法**  
  在 `primary-key-plan.uts` 增加 `PrimaryKeyFieldAudit`（`field`、`totalRows`、`scopeRows`、`emptyRows`、`duplicateGroups`、`usableRows`、`unavailableRows`）、`PrimaryKeyProblemRow`（`importRow`、`issues[]`）、`PrimaryKeyAuditSummary`（`totalRows`、`firstKeyAvailable`、`firstKeyEmpty`、`firstKeyDuplicate`、`needSecondKey`、`allUnusable`）。`perKey[i].scopeRows` 为前序主键都不可用的行；`problemRows` 按行聚合该行实际遇到的空值/重复问题。

- [ ] **Step 4: 运行测试确认通过**  
  Run: `npx vitest run tests/primary-key-plan.test.ts`  
  Expected: 全部 PASS，原有 6 个用例也保持 PASS。

- [ ] **Step 5: 提交**  
  `git add asset-collector/core/primary-key-plan.uts tests/primary-key-plan.test.ts && git commit -m "feat: 主键审查结构化数据与 9 类测试"`

---

### Task 2: 设置页审查 UI 与状态刷新

**Files:**
- Modify: `asset-collector/pages/settings/settings.uvue`

**Interfaces:**
- Consumes: Task 1 的 `PrimaryKeyPlan.summary` / `perKey` / `problemRows`
- Produces: 设置页可见审查摘要、问题行列表、两个可点按钮；`onShow` 刷新状态。

- [ ] **Step 1: 渲染审查摘要和问题行**  
  在主键列表下方增加审查区：先显示 `summary` 六项固定文案，再显示 `problemRows`。问题行列表用定高纵向 `scroll-view`，每行内部用横向 `scroll-view` 放问题项 chip；不截断行数。

- [ ] **Step 2: 增加两个可点按钮**  
  “继续用下一主键验证”把下一个候选字段追加到 `primaryKeyFields` 并调用 `persistKeys()`；“返回修正”收起审查区并展开字段选择器，不改已保存主键。

- [ ] **Step 3: 修复状态刷新**  
  `onShow()` 改为先 `await this.reload()` 再 `consumeDetectedQr()`；确保页面实例复用时也能读到最新清单、主键、映射。

- [ ] **Step 4: 验证静态检查**  
  Run: `npm run check`  
  Expected: 0 失败，39 `.uts` / 13 `.uvue`。

- [ ] **Step 5: 提交**  
  `git add asset-collector/pages/settings/settings.uvue && git commit -m "feat: 设置页主键审查摘要与问题行交互"`

---

### Task 3: 依赖安装与完整基线

**Files:**
- Modify: 无（仅生成 `node_modules/`，被 `.gitignore` 忽略）

- [ ] **Step 1: 安装依赖**  
  Run: `npm install`  
  Expected: 生成 `node_modules/`，无报错。

- [ ] **Step 2: 跑静态检查**  
  Run: `npm run check`  
  Expected: 0 失败。

- [ ] **Step 3: 跑全量测试**  
  Run: `npm test -- --run`  
  Expected: 记录实际通过/失败/跳过数；2 个 e2e 中文编码失败若仍存在，单独说明，不混入主键审查结论。

---

### Task 4: 构建 APK 与真机验收

**Files:**
- Generate: `out/android-dev/apk/资产盘点扫码(开发)-0.3.5-signed.apk`（被 `.gitignore` 忽略）

- [ ] **Step 1: 确认设备连接**  
  Run: `adb devices -l`  
  Expected: 出现小米设备且状态为 `device`；否则先解决 USB 调试/授权。

- [ ] **Step 2: 构建开发 APK**  
  Run: `python tools/build_android_apk.py`  
  Expected: 生成签名开发 APK。

- [ ] **Step 3: 安装 APK**  
  Run: `adb install -r "out/android-dev/apk/资产盘点扫码(开发)-0.3.5-signed.apk"`  
  Expected: 安装成功。

- [ ] **Step 4: 真机逐条验收**  
  按 Spec 第四节 10 条逐条点击验证，并记录每条的实际状态变化。任何一条不通过即退回修复并重验。

- [ ] **Step 5: 提交验证记录**  
  将真机验收记录追加到 `docs/superpowers/specs/2026-12-14-primary-key-audit-design.md` 末尾，提交。
