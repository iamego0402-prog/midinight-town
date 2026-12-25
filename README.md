# midinight-town

零点邮局 · 冬日广场。支持挂祝福、投票、广场聊天、我的足迹、新年信和本地音乐试听。

## 第一次启动

安装 [Node.js 24 或更高版本](https://nodejs.org/)，下载并解压仓库，或在终端运行以下命令。项目只用 Node 内置模块，无需 npm install 或云端密钥。

```sh
git clone https://github.com/iamego0402-prog/midinight-town.git
cd midinight-town
npm start
```

Windows 用户也可直接双击根目录的 **START.cmd**，浏览器会自动打开。命令行启动后访问 http://127.0.0.1:17327/ 。没有 npm 时使用 `node dev/server.cjs`。开发服务仅监听本机。用 Ctrl+C 停止，修改源码后重启并刷新页面。端口冲突时可设置环境变量 PORT。

## 本地联调

- 每次启动从 drizzle 的 SQL 创建内存数据库，预置 3 位虚构访客、3 枚祝福、3 条聊天和点赞。重启会清空服务端数据，浏览器仍可能保留本地偏好。空库启动用 `node dev/server.cjs --empty`。
- 普通窗口和无痕窗口分别代表两位访客。在一个窗口挂祝福，另一个窗口可点赞、聊天。刷新后检查各自的足迹。每日限制按北京时间计算。
- 运行 `npm test` 检查构建、访客隔离、挂饰操作、聊天限频、投票、跨日及跨年寄信、演示数据和本地 HTTP 服务。测试需空闲端口 17329。跨年测试只改变测试进程里的时间。
- 本地 SQLite 适配层只实现本项目使用的数据库接口。线上存储、并发和实际浏览器策略需要在部署环境另行验证。

## 本地音乐

在根目录创建 **local-music**，放入自己有权使用的 MP3、M4A、OGG 或 WAV 文件，可搭配同名 JPG 或 PNG 封面，例如 `冬夜.mp3` 和 `冬夜.jpg`。重启后按文件名排序，建议用 01、02 编号。使用原歌单的编号文件名时会读取对应曲目信息。解码能力取决于浏览器，自动播放受限时轻触页面。

也可指定已有文件夹。PowerShell 示例：

```powershell
$env:MUSIC_DIR = 'D:\MyMusic\Town'
npm start
```

只扫描指定目录顶层，请使用专用文件夹。无音频时其他功能照常运行。开发音乐不会进入公开构建。不要提交真实音频、封面、用户数据、数据库、凭证或个人路径。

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
