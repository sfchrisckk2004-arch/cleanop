# CleanOps 薪資計算與出勤記錄模組規格

## 1. 模組目標

本模組把「排班 → 打卡 → 異常 → 審批 → 工時 → 薪資週期 → payroll record」串成同一條可追溯資料鏈。第一版應先保證出勤資料可信，再依公司薪資規則計算；薪資計算器必須保留輸入快照、計算版本與人工調整理由，避免月結後無法重現。

薪資模組的責任是計算與保存薪資記錄，不直接取代銀行發薪或政府報稅。法定扣除、MPF、稅務及加班規則應以公司確認的香港薪酬政策與會計顧問規則配置，不應硬編碼在 UI。

## 2. 功能範圍

### 出勤

- 員工以手機打卡；可選 GPS、站點範圍、工作單與照片證據。
- 支援上班、下班、休息開始、休息結束、外出公幹與手動補卡。
- 每筆出勤都保留來源：mobile、admin、import、api。
- 對照排班產生異常：遲到、早退、漏打卡、站點不符、重複打卡、超時、未排班工作。
- Foreman 可確認小隊資料；District Manager 可處理區域異常；HR／Safety／Quality Manager 可核准政策級更正；Boss 可看全公司但不應任意覆寫原始打卡。
- 原始打卡 immutable；修正以 adjustment record 保存，不直接修改原始事件。

### 薪資

- 建立薪資週期：monthly、biweekly、weekly，含 cut-off、pay date、狀態。
- 員工薪資方案可按月薪、日薪、時薪、工作單計件或混合規則。
- 工時計算來源可選 approved attendance、approved overtime、holiday work、leave、allowance、deduction。
- 支援基本薪資、正常工時、加班、假日工作、夜班、交通／餐飲津貼、獎金、無薪假、扣款與人工調整。
- 計算預覽、逐筆驗證、鎖定、審批、重新開啟需有權限與 audit log。
- Payroll record 保存計算輸入快照與結果；政策更新不應改變已鎖定週期。
- 匯出 CSV／Excel 給外部發薪或會計流程；第一版不做銀行付款。

## 3. 核心資料庫欄位

### `staff_profiles`（既有表擴充）

| 欄位 | 類型 | 規則 |
|---|---|---|
| `id` | bigint PK | 員工主鍵 |
| `employee_code` | varchar(32) | 唯一 |
| `role` | enum | 七級角色 |
| `payroll_code` | varchar(48) | 對接薪資／會計編號，可空 |
| `pay_basis` | enum | monthly、daily、hourly、piece_rate、mixed |
| `base_rate` | decimal(12,2) | 依 pay_basis 解讀；不可為負 |
| `standard_hours_per_day` | decimal(5,2) | 預設 8 |
| `standard_days_per_week` | decimal(4,2) | 預設 5 |
| `overtime_eligible` | boolean | 是否可計算加班 |
| `mpf_scheme_code` | varchar(48) | 法規／外部方案識別碼，可空 |
| `effective_from` / `effective_to` | date | 薪資方案生效區間 |

建議另拆 `employee_pay_rates` 做歷史版本，而不是在員工表覆蓋歷史薪資。

### `work_schedules`

`id`、`staff_id`、`job_id`、`location_id`、`scheduled_start`、`scheduled_end`、`break_minutes`、`shift_type`、`status`（draft／published／changed／cancelled）、`published_at`、`published_by`、`change_reason`、`created_at`、`updated_at`。

排班版本必須可追溯；工作單調整時間時建立新版本，保留原排班。

### `attendance_events`

`id`、`staff_id`、`job_id`、`location_id`、`event_type`（check_in／check_out／break_start／break_end／offsite）、`event_at`、`source`、`device_id`、`latitude`、`longitude`、`accuracy_meters`、`photo_file_id`、`client_event_id`、`created_at`。

`client_event_id` 用於 mobile retry idempotency。原始事件只新增不更新；重複事件以唯一鍵或去重服務阻擋。

### `attendance_sessions`

`id`、`staff_id`、`job_id`、`schedule_id`、`check_in_event_id`、`check_out_event_id`、`worked_minutes`、`break_minutes`、`regular_minutes`、`overtime_minutes`、`attendance_status`（open／complete／anomaly／approved／rejected）、`anomaly_code`、`anomaly_note`、`approved_by`、`approved_at`、`created_at`。

工時欄位由 server 計算，不接受前端直接提交的薪資數字。

### `attendance_adjustments`

`id`、`session_id`、`requested_by`、`approved_by`、`requested_check_in`、`requested_check_out`、`reason_code`、`reason_text`、`evidence_file_id`、`status`（requested／approved／rejected）、`created_at`、`decided_at`。

### `leave_requests`

`id`、`staff_id`、`leave_type`、`start_at`、`end_at`、`requested_minutes`、`paid_ratio`、`reason`、`attachment_file_id`、`status`（draft／submitted／approved／rejected／cancelled）、`approver_id`、`decided_at`、`created_at`。

### `payroll_periods`

`id`、`period_code`、`frequency`、`period_start`、`period_end`、`cutoff_at`、`pay_date`、`status`（draft／calculating／review／approved／locked／exported）、`calculation_version`、`created_by`、`approved_by`、`locked_at`、`created_at`。

`period_code` 唯一；locked 後禁止一般使用者修改輸入。

### `payroll_records`

`id`、`period_id`、`staff_id`、`gross_amount`、`total_allowance`、`total_deduction`、`net_amount`、`regular_minutes`、`overtime_minutes`、`leave_minutes`、`holiday_minutes`、`currency`、`status`（draft／review／approved／locked）、`input_snapshot` JSON、`calculation_breakdown` JSON、`manual_adjustment_amount`、`manual_adjustment_reason`、`calculated_at`、`approved_at`、`locked_at`。

金額欄位使用 decimal，不使用浮點數。`input_snapshot` 保存計算當時的薪資方案、出勤、假期、津貼與扣款輸入。

### `payroll_items`

`id`、`payroll_record_id`、`item_type`（base／overtime／holiday／allowance／bonus／leave／deduction／manual）、`code`、`label`、`quantity`、`rate`、`amount`、`source_type`、`source_id`、`sort_order`。

逐項保存方便查詢「為何本月是這個數字」。

### `payroll_audit_logs`

`id`、`period_id`、`record_id`、`action`（calculate／recalculate／submit／approve／reject／lock／unlock／export）、`actor_id`、`before_snapshot`、`after_snapshot`、`reason`、`created_at`。

## 4. 計算流程

1. HR 建立或確認薪資週期與 cut-off。
2. 系統讀取已發布排班、原始打卡、已批准更正、假期與假日設定。
3. 系統生成異常清單；未處理異常不能自動進入 approved payroll，除非有具名 override。
4. 計算 regular／overtime／holiday minutes，依薪資方案產生 payroll items。
5. HR 預覽並處理人工調整；每個調整都要有原因與權限。
6. HR 提交審批；Operations Manager 可核對工時，Boss 或指定 HR 角色可批准。
7. 系統鎖定週期，產生 payroll records 與 export file，並保留 audit log。

## 5. API 草案

- `hr.staff.list` / `hr.staff.get` / `hr.staff.create` / `hr.staff.update`
- `attendance.clockIn` / `attendance.clockOut` / `attendance.startBreak` / `attendance.endBreak`
- `attendance.myToday` / `attendance.teamToday` / `attendance.anomalies`
- `attendance.adjustment.request` / `attendance.adjustment.decide`
- `leave.submit` / `leave.list` / `leave.decide`
- `payroll.period.create` / `payroll.period.calculate` / `payroll.period.preview`
- `payroll.record.list` / `payroll.record.get` / `payroll.record.adjust`
- `payroll.period.submit` / `payroll.period.approve` / `payroll.period.lock`
- `payroll.export.csv`

所有 mutation 需要 server-side role guard、輸入 schema validation、idempotency key（打卡與重試特別需要），並回傳 domain error code，而不是只回傳字串。

## 6. 權限矩陣摘要

| 動作 | Staff | Foreman | District | Operations | Office Admin | HR/Safety/Quality | Boss |
|---|---:|---:|---:|---:|---:|---:|---:|
| 自己打卡 | ✓ | ✓ | ✓ | ✓ | 可代辦 | ✓ | ✓ |
| 看自己工時 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 看小隊工時 | — | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 改正出勤 | 申請 | 申請 | 審核區域 | 審核營運 | 行政協助 | 審核政策 | 最終例外 |
| 執行計算 | — | — | — | 預覽 | 執行 | 執行／審核 | 查看／批准 |
| 鎖定薪資週期 | — | — | — | — | — | 可授權 | ✓ |

## 7. 必測規則

測試重複打卡、未打卡下班、跨日班次、休息超出排班、站點不符、未批准異常進入薪資、薪資週期鎖定後修改、重算版本與人工調整 audit log。