# CleanOps 七級角色介面 Guide

| 角色 | 平台 | 可見模組 | 主要 CTA |
|---|---|---|---|
| Staff | 手機 App／mobile web | 我的工作、出勤、照片、文件、培訓、公告 | 打卡、開始工作、上傳證據、完成回報 |
| Foreman | App／平板 | 小隊工作、排班、出勤、QC、照片、站點 | 指派、檢查、補位、提交初審 |
| District Manager | App／平板／Web | 區域營運、客戶、站點、安全、QC、KPI | 解決例外、調整排程、檢查站點 |
| Operation Manager | App／平板／Web | 跨區營運、工作類型、排程、KPI、採購 | 跨區調度、核准營運例外、看成本 |
| Office Admin | 平板／Web | HR 主檔、假期、文件、公告、採購行政 | 建立／更新主檔、處理申請、匯出報表 |
| Boss | 全平台 | 全公司 dashboard、審批、投標、成本、設定 | 最終批准、鎖定週期、檢視毛利 |
| HR / Safety / Quality | 平板／Web／檢查手機 | HR 政策、安全、培訓、QC、公告 | 審核政策例外、關閉整改、維護標準 |

## 展示規則

- `?role=staff`、`?role=foreman`、`?role=district_manager`、`?role=operations_manager`、`?role=office_admin`、`?role=boss`、`?role=hr_safety_quality` 可直接開啟對應預覽。
- 預覽用角色切換器只改變展示語境與可見模組；正式角色取自 session，server procedure 必須再次檢查 scope。
- 每個角色的首頁先呈現「今天要做什麼」與下一個 CTA，不把所有模組堆在前線手機畫面。
- 桌面版使用左側模組導覽；平板使用雙欄；手機使用底部主要操作與精簡導覽。

完整平台與權限原則另見 `role-interface-showcase.md` 與技能 reference `role-permission-matrix.md`。
