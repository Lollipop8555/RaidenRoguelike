# 深空突袭 · 构筑射击

竖屏弹幕射击 + 波次构筑的单机网页游戏。局内只控走位，武器自动开火；每段结束进商店，用金币购买武器与道具，同名同阶武器自动合成升阶。

- 引擎：Phaser 4.2 + TypeScript + Vite
- 部署：纯静态，可直接托管到 GitHub Pages
- 离线：内置 PWA，可安装到主屏并断网游玩
- 美术：全部由几何图形程序化生成，无外部素材

## 本地运行

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # 产物在 dist/
npm run preview  # 预览构建产物
npm test         # 纯逻辑单元测试
```

## 玩法

- **移动**：WASD / 方向键，或鼠标 / 触屏相对拖拽。没有开火键。
- **局内**：主武器朝前自动开火；躲子弹、躲敌机；击杀掉金币与道具箱。
- **局间**：每段结束进商店，4 个商品位，可锁定、刷新；武器可卖出（返还 25%），道具不可卖。
- **成长**：主武器随机体固定、不占槽、不可升级，只随关卡增强；6 个武器槽 + 33 件道具构成构筑。
- **关卡**：5 关 × 3 段，每关关底 Boss（3 种原型随机、不连档）。
- **机体**：突击型「锐」/ 重装型「垒」/ 高速型「影」，决定基础属性、主武器与特性。

## 多端适配

逻辑分辨率固定 720×1280（9:16），按可用空间自动切换四种布局：

| 剩余空间 | 布局 |
|---|---|
| 左右够宽（桌面） | 三栏：属性 / 画布 / 武器槽 |
| 上下够高（长屏手机） | 上下信息条（HUD / 操作按钮） |
| 都不够 | HUD 叠在画布上 |
| 手机横屏 | 提示竖屏，可继续 |

## 目录

```
src/
├── core/      纯逻辑（状态、随机、属性、合成、存档）
├── data/      配置表（机体/武器/道具/敌机/编队/关卡/Boss/收益）
├── systems/   规则（关卡、编队、路径、弹幕、商店、道具效果）
├── entities/  Phaser 实体与对象池
├── scenes/    Boot（几何纹理）/ Battle（单场景编排）
└── ui/        DOM 层（布局、HUD、商店、浮层）
```

设计文档在本地 `plans/`（已 gitignore），包含 PRD、决策记录、技术规格、数值表与路线图。

## 持续集成

- `.github/workflows/ci.yml`：PR / 手动触发时跑 `npm ci` → `npm test` → `npm run build`。
- `.github/workflows/deploy.yml`：推送到 `main` 时自动构建并发布到 GitHub Pages。

## 离线与安装（PWA）

- 首次访问后 Service Worker 会预缓存全部构建产物，之后断网 / 飞行模式也能直接开玩；所有美术与音效均为运行时生成，没有需要额外下载的素材。
- 可安装为独立应用：桌面 Chrome / Edge 用地址栏的安装图标，iOS Safari 用「分享 → 添加到主屏幕」。启动后竖屏、无地址栏，与原生体验一致。
- 首次缓存完成会提示「已缓存到本机」；检测到新版本时底部出现「新版本已就绪 / 刷新」，由玩家主动更新，避免局内被打断。
- 配置集中在 `vite.config.ts` 的 `VitePWA()`，图标在 `public/icons/`（按局内几何风格生成）。
- 开发服务器不注册 Service Worker，只有构建产物生效。
- 规则：构建后 `dist/sw.js` 与 `dist/manifest.webmanifest` 为必需产物，若改部署路径请保持 `base: './'`。

本地验证离线：

```bash
npm run build
npm run preview   # http://localhost:4173
```

打开后在 DevTools → Application → Service Workers 勾选 Offline（或直接断网），刷新仍可正常游玩。

## 部署

推送到 `main` 后由 `.github/workflows/deploy.yml` 自动构建并发布；首次需在仓库 Settings → Pages 把 Source 设为 GitHub Actions。构建已配置 `base: './'`，可直接在子路径访问。

## License

[MIT](./LICENSE) © 2026 lollipop
