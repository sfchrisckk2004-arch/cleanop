# CleanOps Dependabot PR #1 Breaking Changes 分析報告

**報告日期：** 2026 年 12 月 1 日  
**專案：** CleanOps standalone 產品  
**GitHub repository：** `sfchrisckk2004-arch/cleanop`  
**分析對象：** Dependabot PR #1 — `chore(deps): bump the production-dependencies group with 53 updates`

---

## 1. 執行摘要

Dependabot PR #1 一次更新 53 個 production dependencies，包含多個 major version upgrade。PR 雖然完成了套件版本更新，但 GitHub Actions quality workflow 失敗，因此目前不應直接合併。

目前確認的主要阻塞原因不是單一 TypeScript 設定問題，而是多個 UI wrapper 同時跨越 major version 後，原有 API 與新版型別不相容：

1. `recharts` 從 `2.15.2` 升至 `3.11.2`，custom tooltip 與 legend content 的型別契約改變。
2. `react-resizable-panels` 從 `3.0.6` 升至 `4.26.0`，`PanelGroup` 與 `PanelResizeHandle` 改名為 `Group` 與 `Separator`。
3. `react-day-picker` 從 `9.11.1` 升至 `10.0.2`，calendar `ClassNames` key 從 `table` 改為 `month_grid`。
4. 新版 React、Express 型別與其他套件同步升級，使型別檢查更加嚴格。

建議不要直接合併 PR #1。應先將大型更新拆成數個可驗證的 upgrade batches，完成 wrapper migration 後再逐批升級其他相依套件。

---

## 2. PR #1 版本變更摘要

| 套件                     | `main` 目前版本 | PR #1 版本 | 風險                                           |
| ------------------------ | --------------: | ---------: | ---------------------------------------------- |
| `recharts`               |        `2.15.2` |   `3.11.2` | 高：custom content 型別與 runtime props 改變   |
| `react-resizable-panels` |         `3.0.6` |   `4.26.0` | 高：元件匯出名稱與部分 props 改變              |
| `react-day-picker`       |        `9.11.1` |   `10.0.2` | 中：ClassNames 與 UI key 改變                  |
| `react`                  |        `19.2.1` |   `19.3.1` | 中：放大第三方套件型別差異                     |
| `react-dom`              |        `19.2.1` |   `19.3.1` | 中：與 React 型別同步                          |
| `express`                |        `4.22.3` |    `5.3.0` | 中至高：middleware 與 request handler 型別變化 |
| `@types/express`         |       `4.17.21` |    `5.0.6` | 中至高：server 型別變嚴格                      |
| `react-hook-form`        |        `7.64.0` |   `7.92.0` | 中：需確認 form resolver 相容性                |
| `framer-motion`          |      `12.23.22` |  `14.14.0` | 中：需執行互動與動畫回歸測試                   |

---

## 3. CI 失敗證據

Dependabot PR #1 的 workflow run 顯示以下錯誤：

### 3.1 Calendar 型別錯誤

```text
client/src/components/ui/calendar.tsx(85,9):
' table ' does not exist in type 'Partial<ClassNames>'
```

### 3.2 Recharts 型別錯誤

```text
client/src/components/ui/chart.tsx(107,3):
Property 'payload' does not exist

client/src/components/ui/chart.tsx(112,3):
Property 'label' does not exist

client/src/components/ui/chart.tsx(181,19):
Parameter 'item' implicitly has an 'any' type

client/src/components/ui/chart.tsx(260,39):
Type '"payload" | "verticalAlign"' does not satisfy the constraint ...
```

### 3.3 Resizable panels API 錯誤

```text
client/src/components/ui/resizable.tsx(10,51):
Property 'PanelGroup' does not exist

client/src/components/ui/resizable.tsx(33,51):
Property 'PanelResizeHandle' does not exist
```

### 3.4 Server 型別錯誤

```text
server/_core/storageProxy.ts(6,18):
Conversion of type '{ "": string[]; }' to type 'Record<string, string>'
may be a mistake because neither type sufficiently overlaps with the other.
```

本報告聚焦於前端 Recharts 與元件 API breaking changes；`storageProxy.ts` 應另開 server compatibility 修正工作項目，不建議用前端修正掩蓋該錯誤。

---

## 4. Recharts 2 → 3 變更分析

### 4.1 Tooltip custom content 的 props 型別分離

CleanOps 目前的 `client/src/components/ui/chart.tsx` 使用：

```tsx
React.ComponentProps<typeof RechartsPrimitive.Tooltip>;
```

並從中解構：

```tsx
active;
payload;
label;
```

在 Recharts 3 中，`React.ComponentProps<typeof Tooltip>` 表示傳給 Tooltip 元件的外部 props；chart runtime 注入給 custom content 的 `payload`、`label` 等欄位則屬於 `TooltipContentProps`。因此新版型別不再允許直接從 `ComponentProps<typeof Tooltip>` 取得它們。

### 4.2 建議修正

將 `ChartTooltipContent` 的 props 改成 Recharts 3 對外提供的 `TooltipContentProps`：

```tsx
import type { TooltipContentProps } from "recharts";

type ChartTooltipContentProps = TooltipContentProps &
  React.ComponentProps<"div"> & {
    hideLabel?: boolean;
    hideIndicator?: boolean;
    indicator?: "line" | "dot" | "dashed";
    nameKey?: string;
    labelKey?: string;
  };
```

再將 component signature 改成：

```tsx
function ChartTooltipContent({
  active,
  payload,
  label,
  labelFormatter,
  ...props
}: ChartTooltipContentProps) {
  // existing rendering logic
}
```

這樣可取得新版 custom content 需要的：

- `active`
- `payload`
- `label`
- `coordinate`
- `accessibilityLayer`
- `activeIndex`

### 4.3 Tooltip payload 型別安全

目前程式碼使用：

```tsx
item.payload.fill;
```

建議改成：

```tsx
item.payload?.fill;
```

因為 Recharts 3 的 payload entry 中，`payload` 可能為 `undefined`。此外，`filter` 與 `map` 應由 `TooltipContentProps` 自動推導型別；若仍出現 implicit `any`，可使用官方 export 的 `TooltipPayloadEntry`：

```tsx
import type { TooltipPayloadEntry } from "recharts";

const visibleItems = (payload ?? []).filter(
  (item: TooltipPayloadEntry) => item.type !== "none"
);
```

不建議用 `any` 或在整個 chart wrapper 上加 `// @ts-ignore`。

### 4.4 Legend custom content 的 payload 來源改變

目前程式碼使用：

```tsx
Pick<RechartsPrimitive.LegendProps, "payload" | "verticalAlign">;
```

Recharts 3 的 `LegendProps` 是 `<Legend />` 外部元件 props，官方刻意將 runtime `payload` 從這個型別中排除。custom legend content 應使用 `DefaultLegendContentProps` 及 `LegendPayload`。

建議改成：

```tsx
import type { DefaultLegendContentProps, LegendPayload } from "recharts";

type ChartLegendContentProps = React.ComponentProps<"div"> & {
  payload?: ReadonlyArray<LegendPayload>;
  verticalAlign?: DefaultLegendContentProps["verticalAlign"];
  hideIcon?: boolean;
  nameKey?: string;
};
```

並使用：

```tsx
const visiblePayload = (payload ?? []).filter(
  (item: LegendPayload) => item.type !== "none"
);
```

### 4.5 Recharts 建議驗收項目

型別通過後仍應確認：

- Tooltip label 是否顯示正確。
- Tooltip formatter 的 value、name、item、index 是否正確。
- Tooltip 中的顏色 indicator 是否仍使用 chart data 的 fill 或 color。
- Legend icon、color、label 是否正常。
- 空 payload、undefined payload 是否不會造成 runtime exception。
- responsive container 在 dashboard card 中仍維持正確尺寸。

---

## 5. `react-resizable-panels` 3 → 4 API 變更

### 5.1 API 對照

| v3 API              | v4 API                              | CleanOps 影響                                    |
| ------------------- | ----------------------------------- | ------------------------------------------------ |
| `PanelGroup`        | `Group`                             | `ResizablePanelGroup` wrapper 需改 import 與 JSX |
| `PanelResizeHandle` | `Separator`                         | `ResizableHandle` wrapper 需改 import 與 JSX     |
| `Panel`             | `Panel`                             | 可繼續使用，但需確認 props 型別                  |
| `direction`         | `orientation`                       | 需檢查所有呼叫端                                 |
| `onLayout`          | `onLayoutChange`／`onLayoutChanged` | 需檢查 layout callback                           |

### 5.2 建議修正

`ResizablePanelGroup`：

```tsx
function ResizablePanelGroup({
  className,
  ...props
}: React.ComponentProps<typeof ResizablePrimitive.Group>) {
  return (
    <ResizablePrimitive.Group
      data-slot="resizable-panel-group"
      className={cn(
        "flex h-full w-full data-[panel-group-direction=vertical]:flex-col",
        className
      )}
      {...props}
    />
  );
}
```

`ResizableHandle`：

```tsx
function ResizableHandle({
  withHandle,
  className,
  ...props
}: React.ComponentProps<typeof ResizablePrimitive.Separator> & {
  withHandle?: boolean;
}) {
  return (
    <ResizablePrimitive.Separator
      data-slot="resizable-handle"
      className={cn(
        "bg-border focus-visible:ring-ring relative flex w-px items-center justify-center",
        className
      )}
      {...props}
    >
      {withHandle && (
        <div className="bg-border z-10 flex h-4 w-3 items-center justify-center rounded-xs border">
          <GripVerticalIcon className="size-2.5" />
        </div>
      )}
    </ResizablePrimitive.Separator>
  );
}
```

### 5.3 相容層建議

如果 CleanOps 已有多個地方使用：

```tsx
<ResizablePanelGroup direction="horizontal">
```

不必一次修改所有頁面，可以在 wrapper 保留原本的 CleanOps API，再轉換至新版 API：

```tsx
type ResizablePanelGroupProps = Omit<
  React.ComponentProps<typeof ResizablePrimitive.Group>,
  "orientation"
> & {
  direction?: "horizontal" | "vertical";
};
```

在 wrapper 內：

```tsx
<ResizablePrimitive.Group orientation={direction} {...props} />
```

但必須先使用 ripgrep 找出所有使用端：

```bash
rg "direction=|onLayout|PanelGroup|PanelResizeHandle|ResizablePanelGroup" client server
```

### 5.4 Resizable 驗收項目

- Panel 是否仍能水平及垂直拖曳。
- Separator 的 keyboard accessibility 是否正常。
- `withHandle` 視覺樣式是否仍正確。
- panel default size、min size、max size 是否維持。
- `onLayoutChange` 是否仍能儲存使用者 layout。
- 手機版與 pad 版 responsive layout 是否正常。

---

## 6. `react-day-picker` 9 → 10 相關變更

PR #1 還包含一個非 Recharts 但同樣會阻擋 typecheck 的 breaking change。

目前 `calendar.tsx` 使用：

```tsx
classNames={{
  table: "w-full border-collapse",
}}
```

在 v10，`ClassNames` 不再接受 `table`，月曆表格對應的新 key 是 `month_grid`：

```tsx
classNames={{
  month_grid: "w-full border-collapse",
}}
```

建議同步檢查以下 key：

- `month_grid`
- `month_caption`
- `months`
- `week`
- `weeks`
- `weekday`
- `weekdays`
- `week_number`
- `week_number_header`

---

## 7. 建議修正順序

### Phase 1：低風險 UI API migration

1. `react-resizable-panels`：`PanelGroup` → `Group`。
2. `react-resizable-panels`：`PanelResizeHandle` → `Separator`。
3. 檢查 `direction`、`onLayout` 等使用端。
4. `react-day-picker`：`table` → `month_grid`。

### Phase 2：Recharts wrapper migration

1. `ChartTooltipContent` 使用 `TooltipContentProps`。
2. `ChartLegendContent` 使用 `DefaultLegendContentProps` 與 `LegendPayload`。
3. `item.payload.fill` 改成 `item.payload?.fill`。
4. 移除 implicit `any`。
5. 檢查 formatter 與 legend payload runtime 行為。

### Phase 3：Server 型別修正

另開 server 工作項目處理：

```text
server/_core/storageProxy.ts(6,18)
```

此錯誤與前端 UI migration 無關，不應以全域 `any` 或 `unknown` 強制轉換直接掩蓋。應先確認 storage proxy 的實際資料結構，再建立正確 interface。

### Phase 4：分批處理其他 major 或高風險更新

建議依下列順序逐批處理：

1. UI wrappers：Recharts、Resizable Panels、Day Picker。
2. Express 與 `@types/express`。
3. React Hook Form 與 resolver。
4. TRPC、Radix、lucide-react 等大型套件群組。
5. 其餘工具與 runtime dependencies。

每一批都應執行：

```bash
pnpm check
pnpm test -- --run
pnpm build
```

---

## 8. 驗收標準

### 自動化驗證

- `pnpm check` 通過。
- `pnpm test -- --run` 全部通過。
- `pnpm build` 通過。
- `pnpm audit --prod --audit-level=high` 沒有 high／critical vulnerabilities。
- GitHub Actions quality workflow 成功。

### UI 回歸驗證

- Dashboard 圖表能正常 render。
- Tooltip 在滑鼠與 keyboard interaction 下正常。
- Legend 顏色與 icon 正確。
- Resizable panel 可拖曳且不破壞 layout。
- Calendar 日期、月份、range selection 正常。
- staff、foreman、district manager、operation manager 等不同角色介面不受影響。
- desktop、pad、mobile 三種 viewport 均完成基本驗證。

### 合併條件

在以下條件全部滿足前，不應合併 PR #1：

- 所有 typecheck errors 已修正。
- 所有 tests 與 build 通過。
- 受影響元件完成 UI 回歸測試。
- Dependency Review 與 CodeQL repository 功能已啟用並成功執行。
- 大型 dependency update 的變更範圍與 rollback 方式已確認。

---

## 9. 結論

PR #1 的核心問題是一次合併過多跨 major version 的更新。Recharts 3 與 `react-resizable-panels` 4 的型別及元件 API 改變，直接影響 CleanOps 現有的 shadcn/ui-style wrappers；`react-day-picker` 10 則額外造成 calendar class key 錯誤。

最安全的處理方式是先建立獨立 upgrade branch，優先完成三個 UI wrapper migration，再分批處理 Express、React、form、TRPC 與其他 dependencies。完成後以 `pnpm check`、tests、build、GitHub Actions 與實際 UI regression 作為合併門檻，不建議直接將目前 PR #1 合併到 `main`。
