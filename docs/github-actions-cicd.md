# CleanOps GitHub Actions CI/CD

Workflow：`.github/workflows/ci-cd.yml`

相依性更新設定：`.github/dependabot.yml`

Webdev managed deployment：`docs/webdev-managed-deployment.md`

## CI

CI 會在 Pull Request 指向 `main`、push 到 `main`，以及手動執行 workflow 時執行：

1. Node.js 22 + pnpm 10.18.0
2. `pnpm install --frozen-lockfile`
3. `pnpm check`
4. `pnpm test -- --run`
5. `pnpm build`

此外，quality job 會執行 `pnpm audit --prod --audit-level=high`；production dependency 出現 high 或 critical 漏洞時會阻止 CI 通過。

## 安全掃描

### Dependabot

Dependabot 每週一香港時間 06:00 檢查 npm／pnpm 相依性，將 production dependencies 與 development tooling 分組建立更新 PR，並標記 `dependencies` 與 `security`。

### Dependency Review

Pull Request 會執行 `actions/dependency-review-action`。新增或更新的 dependency 出現 high 或 critical advisories 時，PR check 會失敗；這個 job 不使用 production secrets。

### CodeQL

Pull Request、`main` push 與手動 workflow 都會執行 JavaScript／TypeScript CodeQL 分析，結果上傳至 GitHub Code Scanning。Repository 需要啟用 Code Security／Advanced Security 相關功能；若帳戶方案未提供，需在 GitHub Settings 啟用後才會產生完整分析結果。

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
- 本次本地 baseline：`pnpm audit --prod --audit-level=high` 沒有 high／critical，但回報 2 個 moderate production advisories；完整 `pnpm audit` 另發現 dev tooling（Vitest／tinypool／tar）存在 critical advisories，已交由 Dependabot 與 dependency review 追蹤，不應忽略或以 audit allowlist 靜默掩蓋。
- CleanOps 已配置 Webdev Dockerfile／port 3000／`/api/health`，但 Auto Publish 目前仍是關閉狀態；只能由使用者在 Webdev publishing settings 手動開啟，不能透過 API 代開。
