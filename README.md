# TalkDeck

TalkDeck 是一个面向中文口播录制的公开 Skill 与本地优先网站。它把一篇完整口播稿转换成连续的“段落任务卡 / 原稿”双栏文档：录制者主要看左侧明确这一段要完成什么表达，忘词时再看右侧原稿。

核心原则只有一个：按完整意思切分，不按字数、标点、时长或页面切分。

## 使用方式

1. 使用仓库中的 `$talkdeck` Skill 处理已经定稿的口播稿。
2. 得到通过校验的 `talkdeck.md`。
3. 打开 TalkDeck 网站，导入 `talkdeck.md`。
4. 沿页面连续向下录制，不分页，也不需要 `[断录]`。

网站只接受 `TALKDECK-1`。普通 Markdown、原始口播稿和历史 `prompter.md` 不会被网站静默猜测或转换。

在线录制台：[https://chendashi1024.github.io/talkdeck/](https://chendashi1024.github.io/talkdeck/)

## `$talkdeck` Skill

Skill 位于 [`skills/talkdeck`](skills/talkdeck)。仓库内已通过 `.agents/skills/talkdeck` 注册；复制该目录或用兼容的 Skill 安装器从本仓库安装后即可使用。

Codex 安装命令：

```bash
python3 ~/.codex/skills/.system/skill-installer/scripts/install-skill-from-github.py \
  --repo chendashi1024/talkdeck \
  --path skills/talkdeck
```

Skill 会先理解整篇内容的目的、听众和核心判断，再完成：

- 按一个完整表达任务切成语义块；独立的情绪转向、判断或过渡即使很短也保留；
- 为每块生成 1–32 字的段落任务提示，通常写成“表达动作 + 内容对象”，不强制关键词数量；
- 在不改原文的前提下加入停顿、重读、语气和升降调；
- 输出 `TALKDECK-1` 格式的 `talkdeck.md`；
- 用来源原稿做字符级保真校验。

它不会改稿、补事实、评分、分页或生成剪辑点。

## `TALKDECK-1` 格式

```markdown
# TalkDeck 结构化口播稿

格式：TALKDECK-1

## 01｜承认自己太装，建立反思起点

我感觉我之前有点太装了。 //

## 02｜用右侧机位说明最初的念稿表现

第一次录视频， / 我把稿子放在镜头右边， / 说话时总要左右看。 //

## 03｜从只顾有用转向真诚与连接

我后来反思了一下， / 问题出在我只顾有用， / 忽略了真诚。 //

## 04｜解释念稿根因不在设备而在精确执念

根因不是设备， / 而是我把精确执行当成了专业标准。 //
```

允许的节奏标记：

- `/`：微停；`//`：短停；
- `**重读**`：强调；
- `〔慢〕〔快〕〔轻〕〔亮〕`：语气；
- `↗` / `↘`：升降调。

禁止 `[断录]`、`---PAGE`、额外标题、代码围栏、HTML、JSON 和 `///` 等非法停顿。完整合同见 [`skills/talkdeck/references/output-contract.md`](skills/talkdeck/references/output-contract.md)。

## 校验

只校验格式：

```bash
node skills/talkdeck/scripts/validate-talkdeck.mjs path/to/talkdeck.md
```

同时校验与来源口播稿一致：

```bash
node skills/talkdeck/scripts/validate-talkdeck.mjs \
  path/to/talkdeck.md \
  --source path/to/口播稿.md
```

返回 `VALID TALKDECK-1` 后才可导入网站。仓库根目录也提供等价入口：

```bash
node tools/validate-talkdeck.js path/to/talkdeck.md --source path/to/口播稿.md
```

## 网站操作

- 鼠标滚轮或触控板：连续滚动；
- `↓` / `Space`：下一个语义块；
- `↑`：上一个语义块；
- `F`：进入或退出全屏；
- `R`：回到开头；
- 拖入文件或点击“导入 talkdeck.md”：载入新稿。

正文与滚动位置只保存在当前浏览器的 `localStorage`，不会上传到服务器。

## 本地开发

```bash
npm install
npm test
npm run check
npm run dev
```

生产构建：

```bash
npm run build
```

静态产物输出到 `dist/`。Vite 使用相对 `base`，可部署到独立域名或子路径。

## 工程结构

```text
skills/talkdeck/                公开 Skill、语义原则、格式合同与校验器
src/talkdeck-document.mjs      网站使用的 TALKDECK-1 合同入口
src/talkdeck-view.mjs          连续双栏视图
src/main.js                    导入、滚动、全屏与本地保存
examples/                      来源稿与 TALKDECK-1 示例
tools/validate-talkdeck.js     仓库级校验入口
```

## 许可证

[MIT](LICENSE)
