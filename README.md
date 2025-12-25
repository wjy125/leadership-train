# leadership-train# leadership-train

本仓库包含前端演示与可选的本地后端（Express + SQLite），可与本地 Ollama embeddings 服务集成以实现向量检索。

要求
- 推荐 Node.js 18+（含全局 `fetch`）；若使用 Node <18，请安装 `node-fetch`。
- 本地运行 Ollama（默认：http://localhost:11434），或设置 `OLLAMA_URL` 环境变量指向你的 Ollama 实例。

安装
```bash
npm install