# CleanOps GitHub Actions CI/CD

Workflow：`.github/workflows/ci-cd.yml`

## CI

CI 會在 Pull Request 指向 `main`、push 到 `main`，以及手動執行 workflow 時執行：

1. Node.js 22 + pnpm 10.18.0
2. `pnpm install --frozen-lockfile`
3. `pnpm check`
4. `pnpm test -- --run`
5. `pnpm build`

## Container CD

push 到 `main` 或手動執行時，quality job 成功後會使用根目錄 `Dockerfile` 建立 image，並推送到：

```text
ghcr.io/<github-owner>/<github-repository>
```

Tag 包含完整 commit SHA；default branch 另有 `main` tag。Workflow 使用 GitHub 內建 `GITHUB_TOKEN`，不把 token 寫入檔案。

## Production deploy

production deploy 不會因普通 push 自動執行。要部署時，從 GitHub Actions 手動執行 workflow，將 `deploy_production` 設為 `true`。此外需在 GitHub `production` Environment 建立：

- `DEPLOY_WEBHOOK_URL`：部署平台提供的 HTTPS webhook URL

建議在 Environment 啟用 required reviewers、branch restrictions 與 deployment protection rules。未配置 webhook 時 job 會安全失敗，不會猜測或呼叫未知服務。

## 安全與限制

- Workflow 不讀取 `.env`、資料庫密碼或 OAuth secret。
- Managed Webdev canonical repository 目前不保證 GitHub Actions 可由平台代執行；此檔案已提交至 GitHub，是否執行取決於 repository 的 Actions policy 與帳戶權限。
- Webdev 的 publish／checkpoint 流程與 GitHub Actions container deploy 是兩條獨立流程；不要把 production credentials 放入 GitHub repository。
