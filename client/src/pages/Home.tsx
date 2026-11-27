import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { trpc } from "@/lib/trpc";
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  ClipboardList,
  Clock3,
  FileText,
  Gauge,
  Gavel,
  HardHat,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  MoreHorizontal,
  PackageSearch,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";

const navGroups = [
  {
    label: "工作中樞",
    items: [
      { path: "/", label: "總覽", icon: LayoutDashboard },
      { path: "/operations", label: "營運工作", icon: ClipboardList, count: "28" },
    ],
  },
  {
    label: "管理模組",
    items: [
      { path: "/hr", label: "HR 人事", icon: UsersRound, count: "6" },
      { path: "/purchase", label: "採購與庫存", icon: PackageSearch, count: "3" },
      { path: "/safety", label: "安全與培訓", icon: ShieldCheck, count: "4" },
      { path: "/clients", label: "客戶與站點", icon: UserRound },
      { path: "/tendering", label: "投標與成本", icon: Gavel },
    ],
  },
  {
    label: "治理",
    items: [
      { path: "/settings", label: "系統設定", icon: Settings2 },
    ],
  },
];

const roleOptions = [
  { id: "boss", label: "Boss level", note: "全公司視圖" },
  { id: "operations", label: "Operation manager", note: "營運與 KPI" },
  { id: "district", label: "District manager", note: "區域項目" },
  { id: "foreman", label: "Foreman", note: "現場小隊" },
  { id: "staff", label: "Staff", note: "我的工作" },
  { id: "office", label: "Office admin", note: "行政與文件" },
  { id: "hr-safety", label: "HR / Safety / Quality", note: "人事、安全、品質" },
];

const tasks = [
  { id: "JOB-2408", title: "Central Plaza 大堂深層清潔", site: "Central Plaza · A 區", owner: "梁美玲", time: "09:00–12:00", type: "深度清潔", status: "進行中", tone: "blue" },
  { id: "JOB-2411", title: "Harbour View 每週清潔", site: "Harbour View · 3/F", owner: "陳志強", time: "10:30–12:30", type: "週工作", status: "待開始", tone: "slate" },
  { id: "JOB-2416", title: "North Point Office QC 複檢", site: "North Point · 18/F", owner: "黃家俊", time: "13:30–14:00", type: "QC 檢查", status: "待處理", tone: "amber" },
  { id: "JOB-2420", title: "Greenwood 交接與照片報告", site: "Greenwood · B1", owner: "林小雯", time: "15:00–16:00", type: "交接工作", status: "已排程", tone: "slate" },
];

const activity = [
  { icon: ClipboardCheck, title: "QC checklist 已提交", detail: "Central Plaza · A 區 · Foreman 陳志強", time: "8 分鐘前", tone: "success" },
  { icon: AlertTriangle, title: "庫存低於安全線", detail: "地板清潔劑 5L · 目前 8 件", time: "23 分鐘前", tone: "warning" },
  { icon: MessageSquareText, title: "客戶新增服務請求", detail: "Harbour View · 更換垃圾桶位置", time: "41 分鐘前", tone: "info" },
  { icon: FileText, title: "新員工入職文件待確認", detail: "Wong Wai · 3 份文件待上傳", time: "1 小時前", tone: "neutral" },
];

const moduleMeta: Record<string, { eyebrow: string; title: string; subtitle: string; action: string }> = {
  "/operations": { eyebrow: "OPERATIONS SYSTEM", title: "營運工作", subtitle: "把日、週、月工作放進同一條可追蹤主線。", action: "新增工作" },
  "/hr": { eyebrow: "HR SYSTEM", title: "HR 人事", subtitle: "人員、出勤、假期與入職狀態一頁掌握。", action: "新增員工" },
  "/purchase": { eyebrow: "PURCHASE SYSTEM", title: "採購與庫存", subtitle: "物料、機械與採購例外集中處理。", action: "建立採購單" },
  "/safety": { eyebrow: "SAFETY & TRAINING", title: "安全與培訓", subtitle: "讓檢查、規則、培訓與回饋形成閉環。", action: "建立檢查" },
  "/clients": { eyebrow: "CLIENT MANAGEMENT", title: "客戶與站點", subtitle: "客戶要求、服務範圍與現場資料有脈絡地連接。", action: "新增客戶" },
  "/tendering": { eyebrow: "TENDERING & COSTING", title: "投標與成本", subtitle: "從需求清單到物料成本，保留每一個假設。", action: "新增投標" },
  "/settings": { eyebrow: "GOVERNANCE", title: "系統設定", subtitle: "角色、工作類型、通知與資料規則。", action: "新增角色" },
};

function statusClass(tone: string) {
  return tone === "blue" ? "status-blue" : tone === "amber" ? "status-amber" : tone === "green" ? "status-green" : "status-neutral";
}

function IconButton({ label, children, onClick }: { label: string; children: React.ReactNode; onClick?: () => void }) {
  return <button className="icon-button" aria-label={label} onClick={onClick}>{children}</button>;
}

function PageHeading({ title, subtitle, action, onAction }: { title: string; subtitle: string; action?: string; onAction?: () => void }) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">CLEANOPS / WORKSPACE</div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {action && <Button className="primary-action" onClick={onAction}><Plus size={17} />{action}</Button>}
    </div>
  );
}

function KpiCard({ label, value, delta, note, icon: Icon, tone }: { label: string; value: string; delta: string; note: string; icon: React.ElementType; tone: string }) {
  return (
    <div className={`kpi-card ${tone}`}>
      <div className="kpi-topline"><span>{label}</span><Icon size={18} /></div>
      <div className="kpi-value-row"><strong>{value}</strong><span className="kpi-delta">{delta}</span></div>
      <div className="kpi-note">{note}</div>
    </div>
  );
}

function Dashboard({ onNavigate }: { onNavigate: (path: string) => void }) {
  const [taskFilter, setTaskFilter] = useState("全部");
  const visibleTasks = taskFilter === "全部" ? tasks : tasks.filter(task => task.status === taskFilter);

  return (
    <>
      <PageHeading title="早安，管理團隊" subtitle="今天 11 月 27 日，先處理 3 個例外，再讓 28 項工作穩定完成。" action="快速新增" onAction={() => toast.success("快速新增入口已準備，下一步可接工作／請假／採購表單")} />
      <div className="kpi-grid">
        <KpiCard label="今日工作" value="28" delta="+4" note="24 項已排班，4 項需要確認" icon={ClipboardList} tone="kpi-teal" />
        <KpiCard label="出勤狀態" value="92%" delta="+3.2%" note="3 名員工尚未打卡，1 項異常" icon={Clock3} tone="kpi-blue" />
        <KpiCard label="QC 待處理" value="4" delta="-2" note="2 項待複檢，2 項待整改" icon={ClipboardCheck} tone="kpi-amber" />
        <KpiCard label="逾時例外" value="3" delta="需處理" note="工作 1 · 安全 1 · 採購 1" icon={AlertTriangle} tone="kpi-coral" />
      </div>

      <div className="dashboard-grid">
        <section className="panel work-panel">
          <div className="panel-header">
            <div><div className="section-kicker">TODAY'S WORK</div><h2>今天的工作</h2></div>
            <div className="panel-actions"><div className="filter-pills">{["全部", "進行中", "待開始", "待處理"].map(filter => <button key={filter} className={taskFilter === filter ? "active" : ""} onClick={() => setTaskFilter(filter)}>{filter}</button>)}</div><IconButton label="更多工作選項"><MoreHorizontal size={18} /></IconButton></div>
          </div>
          <div className="task-list">
            {visibleTasks.map(task => (
              <div className="task-row" key={task.id}>
                <div className="task-time"><span>{task.time.split("–")[0]}</span><small>{task.time.split("–")[1]}</small></div>
                <div className="task-marker" />
                <div className="task-main"><div className="task-title-line"><strong>{task.title}</strong><Badge className={statusClass(task.tone)}>{task.status}</Badge></div><div className="task-meta"><span>{task.site}</span><span>{task.owner}</span><span>{task.type}</span></div></div>
                <button className="row-arrow" onClick={() => toast.info(`${task.id}：${task.title}`)}><ArrowUpRight size={17} /></button>
              </div>
            ))}
          </div>
          <button className="panel-link" onClick={() => onNavigate("/operations")}>查看全部營運工作 <ArrowUpRight size={15} /></button>
        </section>

        <section className="panel activity-panel">
          <div className="panel-header"><div><div className="section-kicker">ATTENTION FEED</div><h2>需要留意</h2></div><Badge className="status-amber">3 個例外</Badge></div>
          <div className="activity-list">{activity.map(item => { const Icon = item.icon; return <div className="activity-row" key={item.title}><div className={`activity-icon ${item.tone}`}><Icon size={16} /></div><div className="activity-copy"><strong>{item.title}</strong><span>{item.detail}</span><small>{item.time}</small></div></div>; })}</div>
          <button className="panel-link" onClick={() => toast.info("例外中心即將接上完整篩選與審批流程")}>開啟例外中心 <ArrowUpRight size={15} /></button>
        </section>
      </div>

      <div className="bottom-grid">
        <section className="panel progress-panel">
          <div className="panel-header"><div><div className="section-kicker">OPERATING RHYTHM</div><h2>本週運作節奏</h2></div><button className="text-button" onClick={() => onNavigate("/operations")}>查看排程</button></div>
          <div className="week-row">{["一", "二", "三", "四", "五", "六", "日"].map((day, i) => <div className={`week-day ${i === 4 ? "today" : ""}`} key={day}><small>11/{24 + i}</small><strong>{day}</strong><span className="day-dot" style={{ opacity: i === 4 ? 1 : 0.2 + i * 0.08 }} /></div>)}</div>
          <div className="progress-summary"><div><strong>87%</strong><span>本週工作準時完成</span></div><div className="progress-track"><span style={{ width: "87%" }} /></div><small>較上週 +5.4%</small></div>
        </section>
        <section className="panel quick-panel"><div className="panel-header"><div><div className="section-kicker">QUICK ACCESS</div><h2>快速入口</h2></div></div><div className="quick-grid">{[{ icon: CalendarDays, label: "查看排程", path: "/operations" }, { icon: UserRound, label: "新增客戶", path: "/clients" }, { icon: ShoppingCart, label: "建立採購單", path: "/purchase" }, { icon: ShieldCheck, label: "安全檢查", path: "/safety" }].map(item => { const Icon = item.icon; return <button key={item.label} onClick={() => onNavigate(item.path)}><Icon size={18} /><span>{item.label}</span><ArrowUpRight size={14} /></button>; })}</div></section>
      </div>
    </>
  );
}

function ModuleView({ path, onAction }: { path: string; onAction: (label: string) => void }) {
  const meta = moduleMeta[path] ?? moduleMeta["/operations"];
  const moduleRows = path === "/hr" ? [
    ["Wong Wai", "清潔員 · Kowloon", "今日已打卡", "入職文件 3/6"],
    ["Chan Mei Ling", "Foreman · Central", "今日已打卡", "證書有效"],
    ["Lee Ho Yin", "清潔員 · North", "未打卡", "假期申請待批"],
    ["Lau Ka Yan", "清潔員 · Island", "今日已打卡", "培訓待完成"],
  ] : path === "/purchase" ? [
    ["PO-2026-118", "地板清潔劑 5L", "安全庫存以下", "待採購"],
    ["PO-2026-117", "一次性手套 M", "Central Plaza", "已下單"],
    ["MCH-042", "洗地機 · Tennant", "保養到期 12/02", "需安排"],
    ["MAT-088", "垃圾袋 240L", "庫存 1,240 件", "正常"],
  ] : path === "/safety" ? [
    ["SAF-032", "Central Plaza 每月安全檢查", "逾期 1 天", "待處理"],
    ["TRN-018", "化學品處理安全培訓", "出席 18/22", "進行中"],
    ["SAF-031", "Harbour View 站點檢查", "已完成", "已關閉"],
    ["ANN-009", "2026 假期安排更新", "已讀 94%", "追蹤中"],
  ] : path === "/clients" ? [
    ["CL-014", "Central Plaza Management", "Central · 大堂／辦公層", "服務中"],
    ["CL-021", "Harbour View Owners", "Wan Chai · 公共區域", "服務中"],
    ["CL-032", "Greenwood School", "Kowloon · 校園", "合約續約中"],
    ["CL-040", "North Point Office", "North Point · 辦公室", "待跟進"],
  ] : path === "/tendering" ? [
    ["TND-026", "Green Tower 清潔服務", "需求清單 12/18", "成本分析中"],
    ["TND-025", "Airport Annex 夜更", "物料清單已完成", "待管理層審批"],
    ["CST-088", "Harbour View 續約", "毛利假設 18.4%", "版本 3"],
    ["TND-024", "Campus Deep Clean", "未收到場地資料", "待補資料"],
  ] : [
    ["JOB-2408", "Central Plaza 大堂深層清潔", "今天 09:00", "進行中"],
    ["JOB-2411", "Harbour View 每週清潔", "今天 10:30", "待開始"],
    ["JOB-2416", "North Point Office QC 複檢", "今天 13:30", "待處理"],
    ["JOB-2420", "Greenwood 交接與照片報告", "今天 15:00", "已排程"],
  ];
  const header = path === "/hr" ? ["員工", "角色／區域", "出勤", "下一事項"] : path === "/purchase" ? ["編號", "物料／機械", "位置／狀態", "進度"] : path === "/safety" ? ["編號", "檢查／培訓", "完成度", "狀態"] : path === "/clients" ? ["客戶", "服務地點", "範圍", "狀態"] : path === "/tendering" ? ["編號", "案件", "資料狀態", "進度"] : ["工作編號", "工作內容", "時間／地點", "狀態"];
  return <>
    <PageHeading title={meta.title} subtitle={meta.subtitle} action={meta.action} onAction={() => onAction(meta.action)} />
    <div className="module-summary-grid"><div className="module-stat"><span>本週總數</span><strong>{path === "/hr" ? "86" : path === "/purchase" ? "42" : path === "/safety" ? "19" : path === "/clients" ? "34" : path === "/tendering" ? "8" : "128"}</strong><small>較上週 <b>+8.6%</b></small></div><div className="module-stat"><span>待處理</span><strong className="accent-number">{path === "/hr" ? "6" : path === "/purchase" ? "3" : path === "/safety" ? "4" : path === "/clients" ? "5" : path === "/tendering" ? "3" : "12"}</strong><small>需要今天處理</small></div><div className="module-stat"><span>完成率</span><strong>87%</strong><small>目標 90%</small></div><div className="module-stat"><span>最後更新</span><strong className="time-number">08:52</strong><small>資料自動同步</small></div></div>
    <section className="panel module-table-panel"><div className="table-toolbar"><div className="search-box"><Search size={16} /><input placeholder="搜尋編號、名稱或站點" /></div><div className="toolbar-actions"><Button variant="outline" size="sm"><CalendarDays size={15} />篩選日期</Button><Button variant="outline" size="sm"><MoreHorizontal size={15} /></Button></div></div><div className="data-table"><div className="data-row data-head">{header.map(item => <span key={item}>{item}</span>)}<span /></div>{moduleRows.map((row, index) => <div className="data-row" key={row[0]}>{row.map((cell, i) => <span key={`${row[0]}-${i}`} className={i === 0 ? "row-id" : i === row.length - 1 ? "row-status" : ""}>{i === row.length - 1 ? <Badge className={index === 0 ? "status-amber" : index === 1 ? "status-blue" : "status-neutral"}>{cell}</Badge> : cell}</span>)}<button className="row-more" onClick={() => toast.info(`${row[0]} 詳情面板正在接上資料庫`) }><ArrowUpRight size={16} /></button></div>)}</div><button className="panel-link" onClick={() => toast.info("完整列表與分頁會在資料庫 schema 接上後啟用")}>查看完整列表 <ArrowUpRight size={15} /></button></section>
  </>;
}

export default function Home() {
  const [location, navigate] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const requestedRole = new URLSearchParams(window.location.search).get("role");
  const initialRole = roleOptions.find(role => role.id === requestedRole) ?? roleOptions[0];
  const [activeRole, setActiveRole] = useState(initialRole);
  const auth = trpc.auth.me.useQuery();
  const logout = trpc.auth.logout.useMutation({ onSuccess: () => { toast.success("已登出 CleanOps"); window.location.reload(); } });
  const userName = auth.data?.name || "CleanOps 使用者";
  const initials = userName.slice(0, 2).toUpperCase();
  const isDashboard = location === "/";
  const currentLabel = useMemo(() => navGroups.flatMap(group => group.items).find(item => item.path === location)?.label ?? "總覽", [location]);

  const go = (path: string) => { navigate(path); setMobileOpen(false); };
  const action = (label: string) => toast.success(`${label}入口已開啟`, { description: "下一步接上對應表單與權限流程。" });

  return <div className="cleanops-app">
    <aside className={`sidebar ${mobileOpen ? "mobile-open" : ""}`}>
      <div className="brand-lockup"><div className="brand-mark"><span /><span /><span /></div><div><strong>CleanOps</strong><small>FIELD TO HQ</small></div><button className="mobile-close" onClick={() => setMobileOpen(false)}><X size={18} /></button></div>
      <div className="workspace-chip"><div className="workspace-dot" /><div><span>工作區</span><strong>香港營運中心</strong></div><ChevronDown size={14} /></div>
      <nav className="side-nav">{navGroups.map(group => <div className="nav-group" key={group.label}><div className="nav-group-label">{group.label}</div>{group.items.map(item => { const Icon = item.icon; const active = location === item.path; return <button key={item.path} className={`nav-item ${active ? "active" : ""}`} onClick={() => go(item.path)}><Icon size={18} /><span>{item.label}</span>{item.count && <em>{item.count}</em>}</button>; })}</div>)}</nav>
      <div className="sidebar-bottom"><div className="implementation-card"><div className="implementation-top"><Sparkles size={15} /><span>第一階段</span><b>34%</b></div><strong>止血試點建設中</strong><div className="mini-progress"><span /></div><small>外勤、工作、考勤、後台</small></div><button className="help-link" onClick={() => toast.info("支援中心會在後續版本接入")}>需要協助？ <ArrowUpRight size={14} /></button></div>
    </aside>

    <main className="main-shell">
      <header className="topbar"><button className="mobile-menu" onClick={() => setMobileOpen(true)}><Menu size={20} /></button><div className="breadcrumb"><span>CleanOps</span><span>/</span><strong>{currentLabel}</strong></div><div className="topbar-actions"><div className="role-switcher"><button className="role-button" onClick={() => setRoleOpen(!roleOpen)}><span className="role-dot" /><span>{activeRole.label}</span><ChevronDown size={14} /></button>{roleOpen && <div className="role-menu">{roleOptions.map(role => <button key={role.id} onClick={() => { setActiveRole(role); setRoleOpen(false); toast.success(`已切換至 ${role.label}`); }}><span><strong>{role.label}</strong><small>{role.note}</small></span>{activeRole.id === role.id && <Check size={15} />}</button>)}</div>}</div><IconButton label="搜尋"><Search size={18} /></IconButton><IconButton label="通知"><Bell size={18} /><span className="notification-dot" /></IconButton><div className="profile"><Avatar><AvatarFallback>{initials}</AvatarFallback></Avatar><div><strong>{userName}</strong><small>{activeRole.label}</small></div><button className="profile-menu" onClick={() => logout.mutate()} title="登出"><LogOut size={15} /></button></div></div></header>
      <div className="page-content">{isDashboard ? <Dashboard onNavigate={go} /> : <ModuleView path={location} onAction={action} />}</div>
    </main>
    <div className="mobile-bottom-nav">{navGroups[0].items.map(item => { const Icon = item.icon; return <button key={item.path} className={location === item.path ? "active" : ""} onClick={() => go(item.path)}><Icon size={19} /><span>{item.label}</span></button>; })}<button onClick={() => setMobileOpen(true)}><Menu size={19} /><span>更多</span></button></div>
  </div>;
}
