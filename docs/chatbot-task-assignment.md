# CleanOps 即時聊天與任務指派 Chatbot 架構規格

## 1. 目標

把前線常見的「臨時工作、缺勤替班、客戶要求、主管追問」轉成可搜尋、可指派、可追蹤的工作事件。Chatbot 不直接取代營運主管的權限；它負責理解訊息、提出結構化草稿、呼叫受限工具，最後由有權限的人確認高風險動作。

第一版採用「即時工作留言串＋結構化任務指派」；真正多人即時同步可用 WebSocket 或 SSE，通知、未讀與離線重試要由 server 控制。

## 2. 建議架構

### Client

- Web／平板／手機共用 chat composer。
- 工作詳情內嵌 conversation thread；每個任務都有獨立串。
- 支援文字、圖片、文件、@人員、@角色、快速指令。
- 前線顯示「我需要做什麼」；主管顯示「誰負責、何時完成、是否逾時」。
- optimistic UI 只用於草稿與送出狀態；正式任務狀態以 server event 為準。

### API Server

- Express + tRPC：command/query、權限、validation、transaction。
- Realtime gateway：第一版可用 SSE；需要雙向 typing、presence 或高頻事件時再加 WebSocket。
- Job queue：通知、提醒、附件處理、Chatbot 非同步回覆與 retry。
- Policy engine：檢查角色、區域、項目、任務狀態與可執行工具。
- Audit log：每次 bot 建議、工具呼叫、指派、狀態變更都留記錄。

### Chatbot Orchestrator

1. 接收 user message。
2. 以 conversation／job／client／location context 解析意圖。
3. 將意圖轉為 typed command，例如 `create_task_draft`、`assign_task`、`request_cover`、`update_task_status`。
4. 執行 policy check；讀取資料只可使用 role scope。
5. 低風險讀取直接回答；新增工作、改派人員、改截止時間先產生 confirmation card。
6. 確認後以 transaction 寫入 task、assignment、message、audit log。
7. 發出 realtime events 給相關人員，並建立未讀通知。

## 3. 核心資料表

### `conversations`

`id`、`conversation_type`（job／team／client_request／direct／system）、`job_id`、`client_id`、`location_id`、`title`、`status`（open／resolved／archived）、`created_by`、`created_at`、`updated_at`。

### `conversation_members`

`conversation_id`、`staff_id`、`membership_role`（owner／participant／watcher）、`last_read_message_id`、`muted_until`、`joined_at`。以 `(conversation_id, staff_id)` 作唯一鍵。

### `messages`

`id`、`conversation_id`、`sender_type`（user／bot／system）、`sender_id`、`client_message_id`、`body`、`body_format`（plain／rich／command_result）、`reply_to_id`、`status`（sending／sent／failed／deleted）、`created_at`、`edited_at`。

`client_message_id` 用於 mobile retry 去重；message body 仍保留原文，不把 bot 回答覆蓋到使用者訊息。

### `message_attachments`

`id`、`message_id`、`file_id`、`attachment_type`（photo／document／voice）、`created_at`。

### `task_assignments`

`id`、`job_id`、`assignee_id`、`assigned_by`、`assignment_role`（owner／worker／reviewer）、`status`（proposed／accepted／declined／active／completed）、`accepted_at`、`declined_reason`、`created_at`。

### `task_events`

`id`、`job_id`、`event_type`（created／assigned／reassigned／started／paused／completed／escalated／due_changed）、`actor_type`、`actor_id`、`payload` JSON、`created_at`。

### `bot_runs`

`id`、`conversation_id`、`message_id`、`intent`、`model_name`、`status`（queued／running／needs_confirmation／completed／failed）、`input_snapshot` JSON、`output_snapshot` JSON、`error_code`、`created_at`、`completed_at`。

### `bot_tool_calls`

`id`、`bot_run_id`、`tool_name`、`arguments` JSON、`result` JSON、`policy_decision`（allowed／needs_confirmation／denied）、`confirmed_by`、`confirmed_at`、`created_at`。

## 4. API 設計

### Conversation query

- `chat.conversation.list({ scope, cursor })`
- `chat.conversation.get({ conversationId })`
- `chat.message.list({ conversationId, cursor, limit })`
- `chat.unread.count()`
- `chat.presence.list({ conversationId })`

### Message command

- `chat.message.send({ conversationId, clientMessageId, body, attachmentIds, replyToId })`
- `chat.message.edit({ messageId, body })`
- `chat.message.delete({ messageId })`
- `chat.message.markRead({ conversationId, messageId })`

### Task command

- `task.createDraft({ sourceMessageId, title, workTypeId, locationId, scheduledStart, scheduledEnd, priority })`
- `task.confirmCreate({ draftId })`
- `task.assign({ jobId, assigneeId, assignmentRole, notify })`
- `task.reassign({ jobId, fromAssigneeId, toAssigneeId, reason })`
- `task.requestCover({ jobId, reason, preferredStaffIds })`
- `task.acceptAssignment({ assignmentId })`
- `task.declineAssignment({ assignmentId, reason })`
- `task.updateStatus({ jobId, status, note, attachmentIds })`
- `task.timeline({ jobId, cursor })`

### Bot command

- `bot.run({ conversationId, messageId })`
- `bot.confirmToolCall({ botRunId, toolCallId, confirmationToken })`
- `bot.dismissSuggestion({ botRunId, reason })`
- `bot.feedback({ botRunId, rating, comment })`

### Realtime events

SSE endpoint：`GET /api/realtime/stream?workspaceId=...`，由 server 驗證 `webdev_app_session` 與角色 scope。

事件名稱：

- `conversation.message.created`
- `conversation.message.updated`
- `conversation.read.updated`
- `task.created`
- `task.assignment.proposed`
- `task.assignment.changed`
- `task.status.changed`
- `task.due.reminder`
- `bot.run.updated`
- `notification.created`

事件 payload 必須包含 `eventId`、`occurredAt`、`actor`、`entityType`、`entityId`、`version`，client 以 `eventId` 去重並以 `version` 防止舊事件覆蓋新狀態。

## 5. Chatbot 意圖與工具邊界

| 使用者訊息 | 意圖 | 預設結果 | 是否確認 |
|---|---|---|---|
| 「今日 Central Plaza 有誰當值？」 | query_schedule | 回傳可見排班 | 否 |
| 「幫我建立明天 3 點深清」 | create_task_draft | 產生任務草稿 | 是 |
| 「把這單改派給 Chan Mei Ling」 | reassign_task | 顯示改派確認卡 | 是 |
| 「Lee 未到，找人替班」 | request_cover | 列出合資格員工與衝突 | 是 |
| 「這站點有安全風險」 | create_safety_issue | 建立安全事件草稿 | 是 |
| 「工作完成，附上照片」 | update_status + attach | 更新狀態並關聯附件 | 低風險可直接；依角色政策 |
| 「刪除這個聊天」 | delete_message | 軟刪除自己的訊息 | 是 |

禁止 bot 直接執行：刪除原始出勤、鎖定薪資、改變薪資數字、改變客戶合約、跨區查看非授權資料、代表 Boss 批准高風險流程。

## 6. 任務狀態機

`draft → scheduled → assigned → accepted → in_progress → qc_pending → completed`。

例外分支：`assigned → declined → reassignment_pending`、`in_progress → blocked → escalated`、任何未完成狀態 → `cancelled`。每次轉移需要 actor、時間、原因；前線可更新自己的 started／completed，改派與取消需更高角色。

## 7. 安全、可靠性與成本控制

- 所有查詢先套用角色、區域、項目與客戶 scope；不可只靠前端隱藏按鈕。
- 使用 idempotency key 防止訊息、打卡與任務重複建立。
- bot 只可呼叫 allowlist tools；工具參數用 Zod schema 驗證。
- 任何外部模型輸出視為不可信文字；不可把模型輸出直接當 SQL、權限或狀態。
- 記錄 prompt／tool／decision metadata，但避免保存不必要的個人敏感資料。
- 針對 mobile 斷線：本地 queue、重試、clientMessageId、server ack、失敗可見。
- 非同步 bot run 設 timeout、retry、fallback 到「請主管確認」；不要阻塞前線送出訊息。

## 8. MVP 分期

第一期先做工作留言串、@人員、圖片／文件附件、任務草稿、人工確認、指派與未讀通知。第二期加入 SSE、替班建議、工作類型回覆模板、提醒與 escalation。第三期才加入受控 LLM intent parsing、跨模組查詢與自然語言報表。