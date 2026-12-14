# 导入校验规则流程图设计稿

这是 2026-12-13 由 WorkBuddy 制作的手机端交互设计稿，使用 React 18、Vite 5 和 `@xyflow/react`（ReactFlow）实现。

本目录是 v2 当前“导入校验流程图”的设计基准，替代此前只保存在本地 `out/` 中的版本。

![导入校验流程图](screenshots/reactflow-flow-chart.png)

它是设计稿，不是生产 App 代码。生产页面中的对应实现位于 `components/RuleFlow.uvue`。

## 预览

```powershell
cd docs/design/import-rules-flow
npm install
npm run dev
```

开发服务默认地址为 `http://127.0.0.1:5173/`。

如果不想安装依赖，也可以直接预览已经构建好的版本：

```powershell
cd docs/design/import-rules-flow
npx vite preview --port 5189 --strictPort
```

预览地址为 `http://127.0.0.1:5189/`。

## 预览参数

- `?open=1`：展开“配置说明”，同时显示流程图。
- `?many=1`：显示多条规则时的页面。
- `?sheet=1`：打开添加/编辑规则弹层。
- `?t=数字`：固定流程图动画时间。
- `?static=1`：关闭底部按钮吸附，便于截图。

可组合使用，例如：

```text
http://127.0.0.1:5189/?many=1&open=1
```

## 设计要点

- “必填”和“唯一”使用大白话解释，并配动态流程图。
- “阻止导入”和“仅提示、仍可导入”并排展示，避免误解为二选一流程。
- 校验结果按行聚合，先显示行号，再列出该行全部不合格项。
- 流程图收进“配置说明”的折叠区域，不额外占用一个独立按钮。
- 规则区域不写死在流程图下方，规则增加后仍能正常排布。
- 页面同时保留“添加规则”“保存规则”以及字段、规则、处理、删除操作入口。

## 截图

`screenshots/` 中保存了主页面、展开说明、流程图、添加规则和多规则场景截图，便于换机或离线查看。
