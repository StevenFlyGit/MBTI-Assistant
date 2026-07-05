# MBTI-Assistant (MBTI 桌面记录助手)

这是一个**本地优先、无框架、大模型赋能**的 MBTI 桌面记录助手，基于 Electron 构建。它可以帮助用户记录个人 MBTI 倾向、收集并归档他人的多维度行为片段，并在用户触发时，通过大语言模型提供非诊断性的 MBTI 八维倾向倾向分析与“微行动”计划。

---

## 🏗️ 架构与技术细节

项目秉持**极简、纯净、本地安全**的工程设计理念：
- **无前端框架**：前端使用原生 HTML5、CSS 变量动画与 Vanilla JS，配合自定义的 MBTI 控件实现直观交互。
- **本地优先**：用户所有数据均采用 `JSON` 格式保存在 Electron 规范的用户数据目录下的 `mbti-data.json` 中，不依赖远程云数据库，数据绝对私密。
- **IPC 安全防护**：预加载脚本 [preload.js](file:///src/preload.js) 仅暴露必要的数据读写与 LLM 分析方法，大模型 API 密钥（通过 `.env` 管理）安全留存在 Node.js 主进程中，且主进程对所有 LLM 抛出的异常和日志实施了敏感词脱敏（API Key 过滤），防止密钥泄露至前端控制台。

```mermaid
graph TD
    A[Electron Main Process 主进程] <-->|IPC Bridge 安全桥梁| B[Preload Script 预加载]
    B <--> C[Renderer Frontend 原生前端]
    A -->|本地读写| D[(mbti-data.json)]
    A -->|网络请求| E[OpenAI 兼容接口]
```

---

## 🌟 核心功能矩阵

### 1. 📂 个人 MBTI 画像与动态字形 Avatar
- **四轴开关**：利用定制化的 [mbti-switch.js](file:///src/renderer/mbti-switch.js) 提供直观的维度刻度切换，随时记录并清空自己的倾向。
- **字形生成**：根据用户填写的 MBTI 状态，利用 [mbti-meta.js](file:///src/renderer/mbti-meta.js) 动态渲染无框几何排列的四字母人格头像，使人格特质可视化。
- **自然语言测评**：输入一段自述，大模型将以 JSON 结构评估您的 MBTI 倾向、置信度及八维倾向分析，并支持快捷应用到个人配置中。

### 2. 📝 联系人与行为片段多维度记录
- **登记与管理**：支持维护一个完整的人名录，分类记录与您的关系（同事/朋友/陌生人等）。
- **多维度片段归档**：能对同一个对象记录多条具体的片段（Fragment），可以设定其场景（例如会议、饭局）和种类（语录、行为、习惯、协作、情绪）。

### 3. 🧠 行为倾向 LLM 深度剖析
- **单条行为倾向分析**：利用 LLM 挖掘单条具体行为片段背后体现的心理功能偏好。
- **多条数据聚合分析**：当一个人的行为片段达到一定数量时，可一键进行**整体评估（Aggregate Analysis）**，提取出最稳健的人格标签。
- **今日微行动（Aspiration Plan）**：根据大模型对联系人提取出的性格特质，自动设计相关的每日微习惯，供您点击生成，从而在日常行为里刻意练习与这些特质靠近。

### 4. 🎛️ 常驻托盘与辅助功能
- 桌面助手会以 200x200 像素的小窗口悬浮在桌面上，无边框设计，支持任意拖拽，可随时右键唤起。
- 托盘右键菜单支持：“测试 LLM 配置”、快捷调出页面、平滑退出等。

---

## 🚀 本地快速启动

### 1. 安装依赖并运行

```bash
# 安装所需依赖
npm install

# 启动桌面助手
npm start
```

### 2. 配置 LLM 环境变量

在项目根目录下复制 `.env.example` 并重命名为 `.env`，填入您的大模型 API 密钥：

```ini
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_API_KEY=your-api-key
OPENAI_MODEL=gpt-4o-mini
OPENAI_TRANSCRIBE_MODEL=whisper-1
```

> [!TIP]
> 填写完毕后，可以右键点击托盘图标并选择 **“测试 LLM 配置”** 来快捷验证接口是否连接成功。

---

## 📁 目录结构

```text
├── src/
│   ├── main.js        # 主进程：窗口生命周期管理、本地数据持久化、LLM 驱动与敏感数据打码
│   ├── preload.js     # 预加载脚本：IPC 进程间通信安全封装
│   └── renderer/      # 渲染进程：原生 Web 前端
│       ├── app.css    # 核心样式系统（含暗调暖色系色彩变量）
│       ├── index.html # 桌面悬浮助手入口
│       ├── self.html  # “我的 MBTI”页面
│       ├── self.js    # “我的 MBTI”交互及自然语言自评
│       ├── contacts.html # “观察记录”页面
│       └── contacts.js   # 行为记录、单条/整体评估和微行动生成
```
