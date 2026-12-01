# CleanOps Webdev Managed Deployment

## 目前設定

Webdev 專案已配置：

- Dockerfile：`Dockerfile`
- Runtime port：`3000`
- Health path：`/api/health`
- Server：enabled
- Database：enabled
- Canonical repository：GitHub `sfchrisckk2004-arch/cleanop`
- Auto Publish：目前為 `false`

## 啟用自動部署

Webdev 平台只允許專案擁有人在專案 Dashboard 的 publishing settings 手動開啟 Auto Publish；API 不允許 agent 代理開啟這項設定。

請在 CleanOps Webdev 專案的 publishing settings 開啟：

```text
Auto Publish = On
```

開啟後，每次最新的 canonical `main` checkpoint 被接受，Webdev 會自動建置並發布該 checkpoint。GitHub push 本身不等於部署完成；需以 Webdev Dashboard 的 publication result 為準。

## 交付流程

1. PR 必須先通過 quality、dependency review 與 CodeQL policy。
2. 合併到 GitHub `main`。
3. Webdev 接受新的 canonical checkpoint。
4. Auto Publish 建置 Dockerfile，啟動 `dist/index.js`。
5. Webdev 使用 `/api/health` 驗證服務健康狀態。
6. 在 Dashboard 確認 publication 完成後，才把版本視為 production deployed。

## 重要限制

- CleanOps 是 Express + MySQL full-stack app，不可用 GitHub Pages 作為完整 production deployment。
- GHCR container publishing 與 Webdev managed deployment 是兩條獨立流程；GHCR image 成功不代表 Webdev 已發布。
- Auto Publish 開啟前，GitHub workflow 仍可執行 CI 與 container build，但不會自動讓 Webdev production 更新。
- 只有在 Webdev publication result 成功後，才可對外宣稱部署完成。
