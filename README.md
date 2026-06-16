# 在线练习系统（微信小程序 · 前端）

家长端/学生端的练习系统。基于 **Taro + React + TypeScript** 构建的跨端小程序，后端使用 Flask（独立仓库）。

## 功能一览

- **家长**：上传题单、查看学习进度、停止/恢复题单、AI 智能出题
- **学生**：答题、自动保存、练习完成、查看错题
- **后端**：用户/题单/进度管理、验证码、AI 出题接口（独立仓库，Python Flask）

## 技术栈

| 层级 | 技术 |
|------|------|
| 小程序框架 | Taro 4 + React 18 |
| 语言 | TypeScript |
| 样式 | SCSS + CSS Modules |
| 状态 | React Context + wx.storageSync |
| 后端 | Flask（独立仓库） |
| 部署 | nginx + Docker |

## 环境准备

```bash
# 1. 安装依赖
npm install

# 2. 安装 Taro CLI（如果没装）
npm install -g @tarojs/cli

# 3. 安装微信开发者工具（本机必装）
# https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html
```

## 开发

两种模式，**二选一**：

### 本地开发（连本地 Docker 后端）

```bash
# 1. 先启动后端 Docker
#   在后端项目目录：
#   docker compose up -d   或   docker start quiz-system

# 2. 构建（API 指向本机 127.0.0.1:5000）
npm run build:weapp:dev

# 3. 微信开发者工具 → 导入 dist/ 目录
# 4. 详情 → 本地设置 → 勾选 "不校验合法域名"
```

### 生产开发（连公网 nginx）

```bash
npm run build:weapp
# 构建完成后 dist/ 里的请求地址就是 https://quize.ejfluck.cloud
# 微信开发者工具勾选 "不校验合法域名" 时可以直接用，真机调试也能跑
```

### 持续开发（watch 模式）

```bash
npm run build:weapp:dev      # 一次性打包
# 或
npm run dev:weapp             # watch 模式，改 src/ 自动重编
```

## 项目结构

```
├─ src/
│  ├─ app.config.ts         # 路由与窗口配置
│  ├─ app.tsx               # 应用入口
│  ├─ config.ts             # API 地址（开发/生产自动切换）
│  ├─ pages/                # 页面
│  │  ├─ login/             # 登录页
│  │  ├─ practice/          # 练习首页
│  │  ├─ exam/              # 答题页
│  │  ├─ parent/            # 家长管理（上传/进度/停止/AI 出题）
│  │  ├─ progress/          # 答题详情
│  │  ├─ ai-generate/       # AI 智能出题
│  │  └─ mine/              # 我的
│  ├─ services/api.ts       # API 统一封装
│  ├─ store/AuthContext.tsx # 登录态
│  ├─ styles/               # 全局变量 & mixin
│  └─ types/index.ts        # 全局类型
├─ config/                  # Taro 构建配置
│  ├─ index.ts
│  ├─ dev.ts
│  └─ prod.ts
├─ dist/                    # 构建产物（微信开发者工具导入它）
├─ package.json
└─ project.config.json      # 微信开发者工具项目配置
```

## 构建脚本速查

| 命令 | 作用 | API 地址 |
|------|------|----------|
| `npm run build:weapp` | 生产包 | `https://quize.ejfluck.cloud` |
| `npm run build:weapp:dev` | 本地包 | `http://127.0.0.1:5000` |
| `npm run build:h5` | 网页版（备用） | |
| `npm run build:swan` | 百度小程序 | |

切换环境的核心在 `src/config.ts`：

```ts
const IS_DEV = process.env.NODE_ENV !== 'production';
const DEFAULT_DEV_API_BASE_URL = 'http://localhost:5000';
const DEFAULT_PROD_API_BASE_URL = 'https://quize.ejfluck.cloud';
export const API_BASE_URL =
  process.env.TARO_APP_API_BASE_URL ||
  (IS_DEV ? DEFAULT_DEV_API_BASE_URL : DEFAULT_PROD_API_BASE_URL);
```

`build:weapp:dev` 在 Windows 下会 `set TARO_APP_API_BASE_URL=http://127.0.0.1:5000`，
然后 `config/index.ts` 里通过 `defineConstants` 把它编译期注入代码。

## 部署到小程序生产

1. **后台**：https://mp.weixin.qq.com → 开发管理 → 服务器域名 → request 合法域名里加入 `https://quize.ejfluck.cloud`
2. **构建**：`npm run build:weapp`
3. **上传**：微信开发者工具 → 右上角「上传」→ 填写版本号/备注 → 提交
4. **审核**：回到 mp.weixin.qq.com → 版本管理 → 提交审核
5. 审核通过即可发布

## 常见问题

**Q: 提示 `url not in domain list`？**
A: 小程序后台没配 request 合法域名。按上面的「部署到小程序生产」第 1 步加 `https://quize.ejfluck.cloud`。

**Q: 本地联调验证码出不来？**
A: 1）本地 Docker 起来没？`docker ps` 看 `quiz-system`；2）微信开发者工具勾选「不校验合法域名」；3）用的是不是 `build:weapp:dev` 构建的。

**Q: 手机真机调试看不到验证码？**
A: 1）确保 `build:weapp` 打包的版本；2）确保服务器 `https://quize.ejfluck.cloud` 能访问；3）确保小程序后台已配白名单。

**Q: 编译报文件太多？**
A: `.gitignore` 已排除 `dist`、`node_modules`、`.swc` 等构建产物。若仍有问题，检查你本地是否有其他临时目录。

## 与后端仓库的关系

后端（含 Web 端前端 + Python Flask 后端）在另一个仓库：

**<https://github.com/tdwaofei/quize-together.git>**

```
quize-together/           ← 后端仓库
├─ app/                   ← Flask 后端（API 服务）
├─ app/ui/                ← Web 前端页面
├─ deploy/                ← Nginx、Docker 部署脚本
└─ Dockerfile             ← 容器化部署
```

- 前端仓库：本项目（`ejfquziapp`）—— **微信小程序**
- 后端仓库：`quize-together` —— **Web 端 + Flask API**
- 本地 Docker 映射：`127.0.0.1:5000` → 后端 Flask
- 生产公网：`https://quize.ejfluck.cloud` → nginx → `127.0.0.1:5000`

前后端通过 API 解耦，各自独立部署和管理。要跑起来，需要两个仓库都准备好。
