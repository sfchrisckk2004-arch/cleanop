# CleanOps Payroll / Attendance Database Schema

本文件是 `payroll-attendance.md` 的資料庫專用版本，供 Drizzle migration 與 API 實作使用。所有時間欄位以 UTC 儲存並在 workspace timezone 顯示；金額使用 MySQL `DECIMAL(12,2)`；所有表包含 `created_at`，可變表另有 `updated_at`。

## 表與關聯

| Table | 必要欄位 | 關聯與索引 |
|---|---|---|
| `employee_pay_rates` | `id`, `staff_id`, `pay_basis`, `base_rate`, `effective_from`, `status` | `staff_id + effective_from`、生效區間；歷史版本不可覆蓋 |
| `work_schedules` | `id`, `staff_id`, `job_id`, `location_id`, `scheduled_start`, `scheduled_end`, `status` | `staff_id + scheduled_start`、`job_id`、`location_id` |
| `attendance_events` | `id`, `staff_id`, `event_type`, `event_at`, `source`, `client_event_id` | `staff_id + event_at`、`client_event_id` unique；append-only |
| `attendance_sessions` | `id`, `staff_id`, `schedule_id`, `check_in_event_id`, `check_out_event_id`, `attendance_status` | `staff_id + event_date`、`schedule_id`、status |
| `attendance_adjustments` | `id`, `session_id`, `requested_by`, `reason_code`, `status` | `session_id + status`、`requested_by` |
| `leave_requests` | `id`, `staff_id`, `leave_type`, `start_at`, `end_at`, `requested_minutes`, `status` | `staff_id + start_at`、status |
| `overtime_approvals` | `id`, `staff_id`, `session_id`, `requested_minutes`, `approved_minutes`, `status` | `staff_id + status`、`session_id` |
| `payroll_periods` | `id`, `period_code`, `frequency`, `period_start`, `period_end`, `cutoff_at`, `pay_date`, `status`, `calculation_version` | `period_code` unique、status、date range |
| `payroll_records` | `id`, `period_id`, `staff_id`, `gross_amount`, `total_allowance`, `total_deduction`, `net_amount`, `status` | `period_id + staff_id` unique、status |
| `payroll_items` | `id`, `payroll_record_id`, `item_type`, `code`, `quantity`, `rate`, `amount` | `payroll_record_id`、`source_type + source_id` |
| `payroll_adjustments` | `id`, `payroll_record_id`, `amount`, `reason`, `requested_by`, `approved_by`, `status` | record/status、approver |
| `payroll_audit_logs` | `id`, `period_id`, `record_id`, `action`, `actor_id`, `before_snapshot`, `after_snapshot` | period/time、record/time、actor/time |
| `payroll_locks` | `id`, `period_id`, `locked_by`, `locked_at`, `unlock_reason` | `period_id` unique；鎖定後只允許受控 unlock |

## 欄位約束

- `attendance_events.event_type`：`check_in`, `check_out`, `break_start`, `break_end`, `offsite`。
- `attendance_events.source`：`mobile`, `admin`, `import`, `api`。
- `attendance_sessions.attendance_status`：`open`, `complete`, `anomaly`, `approved`, `rejected`。
- `leave_requests.status`：`draft`, `submitted`, `approved`, `rejected`, `cancelled`。
- `overtime_approvals.status`：`requested`, `approved`, `rejected`, `cancelled`。
- `payroll_periods.status`：`draft`, `calculating`, `review`, `approved`, `locked`, `exported`。
- `payroll_records.status`：`draft`, `review`, `approved`, `locked`。
- 所有 `staff_id`、`job_id`、`location_id`、`period_id`、`record_id` 使用 foreign key；刪除採 restrict 或 soft delete，不 cascade 刪除薪資／證據。
- `input_snapshot`、`calculation_breakdown`、audit snapshot 使用 JSON，但重要查詢值必須另存 typed columns。

## 保留與鎖定

原始打卡、薪資 record、payroll item、audit log 至少依公司法規與會計政策保留；系統預設不自動刪除。附件採 metadata soft delete。`locked` period 不允許一般 update／delete；需要更正時建立 adjustment 或新 calculation version，並要求具名 unlock reason。

## Migration 順序

1. `employee_pay_rates`、`work_schedules`。
2. `attendance_events`、`attendance_sessions`、`attendance_adjustments`、`overtime_approvals`、`leave_requests`。
3. `payroll_periods`、`payroll_records`、`payroll_items`、`payroll_adjustments`。
4. `payroll_audit_logs`、`payroll_locks`。

每次 migration 必須 additive、可重跑，並先為 domain rule 寫 Vitest，再接 managed MySQL。
