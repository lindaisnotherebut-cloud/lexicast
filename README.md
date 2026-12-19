# LEXICAST

基于 **React Three Fiber + Three.js** 构建的 3D 燕尾榫胡桃木唱片翻阅槽与高阶英语播客实时词卡应用，专为 **GitHub Pages** 零服务器静态部署设计。

## 核心特性
- **真实 3D 物理材质（WebGL / PBR）**：程序化生成胡桃木纵纹、端面燕尾榫木纹、凹凸与粗糙度贴图，配合程序化影棚柔光箱（Lightformers）与柔和地面接触投影，无需外部 4K 大图下载即可秒开 60fps。
- **百期播客无压力扩展（窗口化虚拟渲染 + `⌘K` 全局检索）**：支持在 `public/data/episodes.json` 中无限追加至 100+ 期播客，3D 场景自动只渲染当前焦点前后窗口内的实体唱片；支持滚轮翻阅、点击隔板切类、方向键切碟与 `⌘K` 按词/按标题直达。
- **右侧随行档案卡 + 静谧大留白词卡舞台**：首页右侧展示当前唱片 3 个预览高阶词与收藏进度；内置 **《公民凯恩》（55 词）** 与 **《Pain》（精简 C1/C2 22 词）** 两套完整词库，支持表层变形词 0 漏标红、自测模式、英式朗读与本地 `.mp3` 真声挂载。

## 一键部署到 GitHub Pages（3 步）
1. 在 GitHub 新建一个仓库（例如 `lexicast`），将本压缩包解压后的全部文件推送到 `main` 分支：
   ```bash
   git init
   git add .
   git commit -m "feat: initial LexiCast 3D flip-bin release"
   git branch -M main
   git remote add origin https://github.com/<你的用户名>/lexicast.git
   git push -u origin main
   ```
2. 进入仓库 **Settings → Pages → Build and deployment → Source**，选择 **GitHub Actions**。
3. 等待 `.github/workflows/deploy.yml` 自动构建完成（约 1 分钟），即可通过 `https://<你的用户名>.github.io/lexicast/` 在线访问。

## 如何新增第 03 ~ 100 期播客
无需修改任何前端代码：
1. 将新音频解析出的标准 JSON 词表追加到 `public/data/episodes.json`；
2. 若希望在线直接播真声，可将合规 `.mp3` 放到对象存储（如 Cloudflare R2 / AWS S3）后把直链填入 `audioUrl` 字段（或留空，在播放页点击左下角封面挂载本地 `.mp3`）；
3. `git push` 后 GitHub Actions 会自动更新线上站点。

## 本地预览（可选）
```bash
npm install
npm run dev
```
