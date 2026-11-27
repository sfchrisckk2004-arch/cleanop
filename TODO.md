# CleanOps 開發清單

## 1. Core shell 與角色權限

- [ ] 建立登入後 CleanOps dashboard shell，包含左側主導航、頂部角色與工作區切換、今日日期與使用者狀態。
- [ ] 保留七級權限模型：Staff、Foreman、District Manager、Operations Manager、Office Admin、Boss，以及待確認的 HR / Safety / Quality Manager；前端導覽與後端 protected procedures 必須共用同一套角色定義。
- [ ] Staff 以手機優先：只看到自己的任務、打卡、照片、文件、培訓和公告已讀。
- [ ] Foreman 可用 App 與平板處理小隊工作、出勤、照片、QC 初審。
- [ ] District Manager 與 Operations Manager 支援 App、平板、Web；Office Admin 支援平板與 Web；Boss 支援所有平台。

## 2. Dashboard 與工作主線

- [ ] Dashboard 顯示今日工作數、出勤狀態、未完成任務、QC 待處理、安全例外、採購例外與公告／培訓待讀數。
- [ ] 建立 operations 工作列表，至少保存工作類型、日／週／月節奏、站點、客戶、負責人、狀態、優先級、截止時間與是否深度清潔。
- [ ] 工作卡可直接呈現下一個動作：開始、回報、上傳照片、提交 QC、標記完成或升級例外。
- [ ] 保留資料主線：客戶／站點 → 合約／要求 → 排程 → 外勤工作 → 打卡／照片 → QC／安全 → KPI。

## 3. HR System

- [ ] 員工主檔、職位、區域、入職日期、技能／證書與啟用狀態。
- [ ] 出勤記錄與異常打卡狀態。
- [ ] 假期申請、審批狀態與假期安排。
- [ ] Payroll record 保存，並依薪資週期、基本薪資、加班、假期、津貼、扣款、人工調整、審批、鎖定與重算規則產生可追溯明細。
- [ ] 以 immutable attendance events、attendance sessions、leave requests、payroll periods、payroll records/items、audit logs 實作薪資與出勤資料主線。
- [ ] 以 domain tests 覆蓋跨日班、遲到／早退、漏打卡、假日、加班、重算與鎖定後禁止修改。
- [ ] 新員工入職 checklist 與文件狀態。

## 4. Purchase System

- [ ] 採購訂單、供應商、需求清單與訂單狀態。
- [ ] 物料資訊、庫存數量、安全庫存與項目／站點歸集。
- [ ] 機械台帳、購買紀錄、維修與定期保養提醒。
- [ ] 採購例外顯示於 dashboard。

## 5. Operation 與 On-site

- [ ] 日工作、週工作、月工作與深度清潔排程。
- [ ] 工作類型定義與即時工作 chat／留言串；MVP 支援附件、@人員、未讀、任務草稿、人工確認、指派與狀態事件。
- [ ] Chatbot 使用 allowlist tools、server policy、confirmation token、idempotency 與 audit log；高風險薪資／出勤／合約操作不可由 bot 直接執行。
- [ ] 需要多人即時同步時以 SSE／event outbox 實作，事件包含 eventId、version、actor、entityId，client 可去重與離線重試。
- [ ] 前線打卡、可選 GPS、工作照片報告與前／中／後／問題分類。
- [ ] 站點檢查報告、文件上傳與 QC checklist。
- [ ] 大型檔案的 storage metadata、權限、軟刪除與關聯工作／站點。

## 6. Safety、Announcement、Training

- [ ] 一般與定期安全檢查，包含結果、整改責任人、截止時間與關閉狀態。
- [ ] 公司公告可發布規則／法規更新與假期安排，員工可登記已讀。
- [ ] 培訓材料、個人／小組培訓、出席與培訓回饋。

## 7. Client、Tendering、Costing

- [ ] 客戶詳情、服務地點、服務範圍、要求、聯絡人與服務紀錄。
- [ ] 投標案件、需求清單、物料清單與成本分析。
- [ ] 保存成本假設、版本、審批狀態與由投標到合約的轉換鏈接。

## 8. Validation 與交付

- [ ] 執行 `pnpm check`、`pnpm test` 與 `pnpm build`。
- [ ] 驗證 `/manus-routes.json` 包含所有實際 route。
- [ ] 以 managed Preview 檢查桌面、平板與手機主要頁面。
- [ ] 只有在使用者要求公開發佈時才進行 publish；完成變更先建立 checkpoint。
- [ ] 支援 `?role=staff|foreman|district_manager|operations_manager|office_admin|boss|hr_safety_quality` 逐一展示七級角色介面；正式權限不以 query parameter 作為來源。
- [ ] 保存可重複使用技能 `/home/ubuntu/skills/cleanops-standalone/SKILL.md`，並通過 `quick_validate.py`。
