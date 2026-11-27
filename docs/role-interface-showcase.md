# CleanOps 七級角色介面展示

CleanOps 控制台右上角的角色切換器提供七種角色預覽，讓產品討論先以相同資料主線比較各角色看到的工作重點，再把正式權限落到 server policy。

| 角色 | 平台 | 優先模組 | 預設工作重點 |
|---|---|---|---|
| Staff | 手機 | 我的工作、出勤、照片、培訓 | 今日任務、打卡、回報完成 |
| Foreman | 手機／平板 | 小隊工作、QC、照片 | 排班執行、檢查、補位 |
| District Manager | 手機／平板／Web | 區域營運、客戶、安全 | 區域例外、服務品質、缺勤 |
| Operations Manager | 手機／平板／Web | 營運、排程、KPI、採購 | 跨區調度、成本與準時率 |
| Office Admin | 平板／Web | HR、文件、公告、採購行政 | 主檔、假期、文件完整度 |
| Boss | 全平台 | 全公司 dashboard、審批、投標 | 例外、預算、毛利、決策 |
| HR / Safety / Quality | 平板／Web／檢查手機 | HR 政策、安全、培訓、QC | 異常、政策、合規與標準 |

展示方式：開啟 CleanOps 專案後，點擊右上角角色膠囊；選擇角色即可看到目前同一套 dashboard 的角色語境。工程實作時，該切換器只保留給產品展示／管理員，正式使用者角色應由 server session 與 permission matrix 決定。