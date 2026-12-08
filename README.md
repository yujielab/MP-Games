# 走遍美国地产棋 · 联机服务器 + 游戏页面

一个 Cloudflare Worker：`https://mp.cuven.us/` 提供游戏页面，`wss://mp.cuven.us/room/<房间号>` 提供联机房间（每个房间是一个 Durable Object）。

## 源码结构

游戏页面由 `src/` 下的文件拼成 `public/index.html`（生成文件，不进 git）：

```bash
node tools/build.mjs      # 生成 public/index.html
```

设计与各模块约定见 `SPEC.md`。

## 部署

```bash
npx wrangler deploy       # 会先自动运行 node tools/build.mjs
```

部署后打开 `https://mp.cuven.us/health`，看到 `ok` 就说明服务器在运行。

## 本地测试

```bash
node tools/build.mjs && npx wrangler dev
```

然后打开 `http://127.0.0.1:8787/?server=127.0.0.1:8787`。
