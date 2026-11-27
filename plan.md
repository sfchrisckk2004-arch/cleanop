# CleanOps 清潔公司數字化管理系統

## 產品定位

CleanOps 是一套不依賴 Odoo、可在瀏覽器與行動裝置使用的 standalone 清潔公司營運平台。第一版以「一個工作、一條資料主線、一個例外看板」為核心，將前線工作、主管調度、HR、採購、質檢、安全、客戶與管理決策放在同一個系統。

沿用上一版概念中的分階段與資料主線，但重新以 React / Express / tRPC / Drizzle / MySQL 實作，不複製 Odoo 程式碼。

## 已確認範圍

### 主要模組

1. **HR System**：員工資料、出勤、薪資記錄、假期申請、新員工入職。
2. **Purchase System**：採購訂單、庫存控制、物料資訊、機械台帳、維修、保養與採購。
3. **Operation System**：日／週／月工作、即時工作聊天、工作類型定義與回覆、深度清潔排程、照片報告。
4. **On-site Application**：文件上傳、站點檢查報告、工作 QC checklist、前線打卡與現場證據。
5. **Safety**：安全檢查、定期安全檢查、異常追蹤。
6. **Company Announcement**：公司規則／法規更新、假期安排、員工已讀登記。
7. **Training System**：培訓材料、出席、個人／小組培訓、培訓回饋。
8. **Client Management**：客戶詳情、地點、服務範圍、要求、合約與服務紀錄。
9. **Tendering & Costing**：投標案件、需求清單、物料清單、成本分析與報價輸入。
10. **Dashboard & Governance**：按角色的 KPI、例外、待辦與階段驗收。

### 七級權限

使用者已明確列出六級：

1. Staff：只看自己的任務、打卡、照片、文件、培訓與公告已讀。
2. Foreman：現場／小隊調度、平板 checklist、出勤、照片、QC 初審。
3. District Manager：區域項目、排班、客戶服務、質檢、安全與成本例外。
4. Operations Manager：跨區營運、工作類型、排程、KPI、採購／資源例外。
5. Office Admin：員工主檔、假期、文件、公告、採購行政、報表。
6. Boss：全公司視圖、審批、預算、投標與所有管理報告。
7. **待確認角色**：暫以 `HR / Safety / Quality Manager` 作為預留角色，負責 HR 政策、安全檢查、培訓與 QC 標準；正式名稱可由使用者後續確認。

### 平台配置

- Staff：手機 App / mobile-first web app。
- Foreman：手機 App + 平板。
- District Manager：手機、平板、Web。
- Operations Manager：手機、平板、Web。
- Office Admin：平板、Web。
- Boss：全平台。
- HR / Safety / Quality Manager：平板、Web，必要時支援手機檢查。

## 第一版交付範圍（MVP）

第一版先交付一個可操作的管理中樞，而不是一次完成所有模組：

- 登入後的 CleanOps dashboard shell。
- 七級角色導覽與工作區切換。
- 今日工作、出勤狀態、待處理 QC、安全與採購例外卡片。
- 工作列表與狀態、排程、負責人、站點、工作類型。
- 客戶與服務地點摘要。
- 物料／庫存摘要。
- 公告、培訓、假期與待辦活動流。
- 響應式版面：桌面側欄、平板雙欄、手機底部或精簡導覽。
- 使用資料庫保存 dashboard 需要的核心紀錄；未完成模組先以清楚的「即將推出／待配置」狀態呈現，不製造假功能。

## 第二階段

- HR：員工主檔、出勤記錄、假期申請、薪資記錄、入職 checklist。
- Operation：日／週／月工作、深度清潔排程、即時工作 chat、工作類型與回覆模板。
- On-site：前線打卡、GPS 選配、照片報告、檔案上傳、QC checklist。
- Client：客戶、站點、服務範圍與服務要求。
- Payroll / Attendance 詳細規格：薪資週期、加班、假期、異常、審批、鎖定、重算與 audit log；先以完整 payroll record 設計，再逐步實作計算器。
- Chatbot 任務指派 MVP：工作留言串、附件、人工確認的任務草稿、指派、未讀通知；後續以 SSE／event outbox 支援即時推送。
- 角色展示：以 `?role=` 預覽七級介面，但正式 authorization 必須由 server session 與 scope policy 執行。

## 第三階段

- Purchase：採購訂單、物料、庫存、機械、維修、保養與採購流程。
- Safety：安全檢查、定期檢查、整改與安全紀錄。
- Announcement / Training：公告已讀、培訓材料、出席與回饋。
- Tendering / Costing：投標、需求清單、物料清單、成本分析。
- KPI：按角色、區域、項目、時間的營運與成本報告。

## 技術方案

- Frontend：React + TypeScript + Vite + Tailwind CSS + shadcn/ui primitives + lucide-react。
- Backend：Express + tRPC，使用既有 Manus OAuth session contract。
- Database：Managed MySQL + Drizzle ORM，migration additive and deterministic。
- File records：資料庫保留檔案索引與擁有者／站點／工作關聯；大檔案使用 Manus durable object storage，第一版先建立 metadata contract。
- Routing：wouter；保留 `/404`，新增 `/`, `/operations`, `/hr`, `/purchase`, `/safety`, `/clients`, `/tendering`, `/settings`。
- Auth：沿用 starter 的 Manus OAuth 與 `webdev_app_session`，權限判斷在 server protected procedures 執行，不在前端假設權限。
- Testing：TypeScript check、Vitest，先測核心 selectors / permission matrix / domain validators；再接資料庫整合測試。
- Realtime：MVP 採工作留言串；需要多人即時同步時採 SSE + event outbox，只有 presence／typing 等雙向需求才加入 WebSocket。
- Reusable workflow：`/home/ubuntu/skills/cleanops-standalone/SKILL.md` 保存 CleanOps standalone 的規格、schema、權限與交付流程。

## 設計方向

### 候選風格

- CleanOps Command Center（0.05）：深墨綠導覽、紙白內容面、珊瑚橙例外訊號，偏營運控制室。
- Field Ledger（0.07）：米白底、靛藍文字、工單卡與現場紀錄紙張感，偏流程與證據。
- Safety Signal（0.04）：深色工作區、琥珀警示、薄荷綠完成狀態，偏風險監控。

### 已選風格：CleanOps Command Center

- **Design Movement**：現代營運控制台，混合現場作業面板與總部週會報告。
- **Core Principles**：清楚優先級、資料先於裝飾、例外高對比、前線操作少輸入。
- **Color Philosophy**：墨綠代表穩定與管理責任；暖白降低長時間使用疲勞；橙色只代表需要處理的風險，不作裝飾。
- **Layout Paradigm**：固定左側導覽＋寬內容工作區；上方是一句清晰的當日狀態，主區以非對稱卡片呈現「現在要做什麼」。
- **Signature Elements**：資料節點與短橫線 motif、左側角色膠囊、例外卡片的橙色邊條。
- **Interaction Philosophy**：每個工作卡片都直接提供下一個動作；狀態變更用明確動詞而不是抽象 icon。
- **Animation**：只用 150–220ms 的淡入、卡片狀態轉換與數字微動效；不使用會干擾現場工作的連續動畫。
- **Typography System**：Noto Sans TC 或系統 sans；頁面標題 30–36px，卡片標題 16–20px，正文至少 14px，前線操作按鈕至少 44px 高。
- **Brand Essence**：讓清潔公司把「人、工、物、風險」放在同一條可追蹤主線上。人格：可靠、直接、務實。
- **Brand Voice**：標題說明當下狀態，CTA 使用動詞。例如「今天有 8 項工作要完成」、「先處理 3 個逾時例外」。
- **Wordmark & Logo**：CleanOps 字標搭配三個連接節點，代表工作、現場與管理資料互通。
- **Signature Brand Color**：#0B4D46。

## 開發與交付流程

1. 完成計劃與 TODO，初始化 TypeScript diagnostics。
2. 建立核心 schema、seed-ready query layer 與 permission matrix。
3. 建立 dashboard、sidebar、role switcher、responsive layout。
4. 建立 operations / HR / purchase / safety / clients / tendering route placeholders，保持每頁可導航。
5. 開啟平台管理的 dev server，執行 `pnpm check`、`pnpm test`、`pnpm build`。
6. 用 managed Preview screenshot 檢查桌面與手機主要路徑。
7. 在確認結果後建立 checkpoint；不自動公開發佈，除非使用者另行要求。

## 待確認事項

- 第七級正式角色名稱與權限邊界。
- 薪資模組是只保存 payroll record，還是需要完整薪資計算。
- 即時工作 chat 是否需要真正多人即時推送，或 MVP 先做工作留言串。
- 是否需要 GPS／電子圍欄與離線模式。
- 是否要接 Stripe、WhatsApp、SMS 或其他第三方服務。
