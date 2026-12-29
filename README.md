# 零点小镇

## 线上维护入口 · 2026-12-29

请从 [production](production/) 开始。站点为 https://midnight-town.pages.dev/ 。本次是手动快照，提交到 GitHub 不代表已部署。

- 前端和邀请页在 production/pages。Cloudflare Pages 路由、响应头、R2 Worker 与 wrangler.json 一起维护。浏览器会连接正式 API，测试写入前请先切换到隔离环境。
- 后端在 production/deploy，入口为 server.cjs。业务处理还依赖 production/dist/server/index.js，这是服务器在用的打包文件，内含旧静态资源。请保留此文件，根目录构建脚本无法生成它。管理页面在 production/console，后台预览有独立的 preview 副本。
- 用 Node.js 24 在 production 目录运行 npm test。测试使用临时凭据和空 SQLite 库，检查 6 个迁移、每日三枚挂饰的并发限制、内容过滤、房间重连、健康接口及管理首页，需本地端口 28327 和 28328。
- 部署参考 deploy/midnight-town.service。需单独配置 ORIGIN、DB_FILE、MUSIC_DIR 和 systemd 凭据 sign.key、setup.sha256。控制台 cloud.json 仅为空模板，保留服务器配置。不要公开凭据、用户数据、音乐文件或数据库。反向代理、云端存储和运行环境需独立管理。
- 核对范围包括 11 个公开页面及资源、服务器程序和迁移文件。Pages Worker 与路由配置来自本地发布目录，未从云端导出验证。

## 旧版开发示例

以下内容仅适用于根目录的历史版本。根目录 npm start 和 npm run build 不对应当前线上版本。


在冬日广场的树上挂一份祝福，打开公告牌看点赞排行和祝福地图。广场聊天从首页独立进入。还能在“我的足迹”中找回自己的挂饰和新年信。

## 第一次启动

安装 [Node.js 24 或更高版本](https://nodejs.org/)，下载并解压仓库，或在终端运行以下命令。项目只用 Node 内置模块，无需 npm install 或云端密钥。

```sh
git clone https://github.com/iamego0402-prog/midinight-town.git
cd midinight-town
npm start
```

Windows 用户也可直接双击根目录的 **START.cmd**，浏览器会自动打开。命令行启动后访问 http://127.0.0.1:17327/ 。没有 npm 时使用 `node dev/server.cjs`。开发服务仅监听本机。用 Ctrl+C 停止，修改源码后重启并刷新页面。端口冲突时可设置环境变量 PORT。

## 当前旅人

首页倒计时下方和广场显示同一个在线人数，包括自己。后台按最近 45 秒内活跃的匿名浏览器身份去重，同一浏览器共用身份的标签页只算一次。页面切到后台后暂停刷新。模拟访客不参与计数，断线时人数显示为“重连中”。

## 祝福地图

- 在“公告牌 → 祝福地图”查看各地区的累计祝福数。按份数降序排列，同数并列，例如 1、1、3。只统计仍在树上且标注了具体地区的公开祝福，不受点赞榜前 100 条的限制。
- 修改地区会转移计数，删除后扣除，恢复时重新计入。未填地区和仅标注“中国”的旧记录不参与排名，不推断访客位置。
- 地区简称在 `app/regions.json` 中维护，“其他”涵盖其他国家或地区。修改显示名时请保留存储代码，确保历史数据可用。

## 本地联调

- 每次启动从 drizzle 的 SQL 创建内存数据库，预置 3 位虚构访客、3 枚祝福、3 条聊天和点赞。重启会清空服务端数据，浏览器仍可能保留本地偏好。空库启动用 `node dev/server.cjs --empty`。
- 普通窗口和无痕窗口分别代表两位访客。在一个窗口挂祝福，另一个窗口可点赞、聊天。刷新后检查各自的足迹。每日限制按北京时间计算。
- 运行 `npm test` 检查构建、访客隔离、挂饰操作、聊天限频、投票、跨日及跨年寄信、演示数据和本地 HTTP 服务。测试需空闲端口 17329。跨年测试只改变测试进程里的时间。
- 本地 SQLite 适配层只实现本项目使用的数据库接口。线上存储、并发和实际浏览器策略需要在部署环境另行验证。

## 本地音乐

在根目录创建 **local-music**，放入自己有权使用的 MP3、M4A、OGG 或 WAV 文件，例如 `冬夜.mp3`。歌单只显示文字。将同名 JPG 或 PNG 封面（如 `冬夜.jpg`）放在音频旁，黑胶中心就会随曲目切换封面。重启后按文件名排序，建议用 01、02 编号。使用原歌单的编号文件名时会读取对应曲目信息。解码能力取决于浏览器，自动播放受限时轻触页面。

也可指定已有文件夹。PowerShell 示例：

```powershell
$env:MUSIC_DIR = 'D:\MyMusic\Town'
npm start
```

只扫描指定目录顶层，请使用专用文件夹。无音频时其他功能照常运行。开发音乐不会进入公开构建。不要提交真实音频、封面、用户数据、数据库、凭证或个人路径。

### 可选的唱片缩略图

正式站使用 96×96 的 WebP 小图。维护者如已安装 Playwright 和 Chromium，可以在仓库根目录运行 `node dev/labels.cjs`，再运行 `npm run build`。工具从 MUSIC_DIR 或 local-music 读取与 app/media.json 校验值匹配的封面，生成本地 outputs/disc-labels.json。更换曲库后重新生成。使用已安装的 Edge 时可将 BROWSER_CHANNEL 设为 msedge。不要提交图片缓存。

没有缩略图时，播放器只加载当前曲目的封面。封面未就绪时显示像素雪人，不影响音频播放。

## 代码与协作

| 位置 | 用途 |
| --- | --- |
| app/index.html、winter.css、scene.js | 界面、像素场景、交互与跨年动画 |
| app/online.js、regions.json | 访客身份、同步、地区列表 |
| app/player.js、playlist.json、media.json | 播放器及线上曲库清单 |
| worker.mjs、drizzle/ | 服务端接口和数据库迁移 |
| dev/ | 仅本地使用的启动器、SQLite 适配、模拟数据和测试 |
| build.mjs | 生成 dist 中的 Sites 部署文件 |

从最新 main 新建功能分支，完成修改后运行 npm test，提交 Pull Request 并附验证步骤。界面修改请检查横屏 16∶9、竖屏 9∶16 和拖动边界。新增数据库字段时追加 SQL 迁移，保留已有迁移。

`npm run build` 只构建，不发布。线上依赖 Sites 的 DB 和 BUCKET 绑定及获授权的媒体对象。请勿在本地联调时连接真实数据库。发布由站点维护者单独执行。
