# 走遍美国地产棋 · 联机服务器 + 游戏页面

一个 Cloudflare Worker：`https://mp.cuven.us/` 提供游戏页面，`wss://mp.cuven.us/room/<房间号>` 提供联机房间（每个房间是一个 Durable Object）。

## 玩法

- **经典模式**：2–4 人，买城市、收过路费，回合用完时身家最高者胜。
- **双人对决（1v1）**：20 / 30 / 40 回合（默认 30，约 20 分钟），可以对电脑、同屏好友或联机。
  每次掷骰前选倍率（x1/x2/x3，决胜时刻开放 x5，花能量），这一步进出的钱都按倍率放大；
  三张公开悬赏先到先得；拆迁队、防护罩、强行收购、对手停在你的城市时可以花能量“加价”；
  最后几回合是“决胜时刻”（过路费 ×1.5、旅费翻倍）；落后方有逆袭加成；凑齐 3 个地区的全部城市直接获胜。
  掷骰按钮上方会预报前方 2–12 步的收支，最好/最坏和安全概率。

## 源码结构

游戏页面由 `src/` 下的文件拼成 `public/index.html`（生成文件，不进 git）：

```bash
node tools/build.mjs      # 生成 public/index.html
```

设计与各模块约定见 `SPEC.md`；三条开发线的记录见 `notes/`（engine / fx / ui / review-1）。

```bash
node tests/run.js                                   # 规则引擎测试：经典回归、对决规则、模糊测试、2000 局模拟
node tools/e2e.cjs --mode duel --fast               # 浏览器里自动打完一整局（需要 Playwright）
python3 tools/fonts.py                              # 文字有变化后重新生成内嵌字体子集
```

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
