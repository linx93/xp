@echo off
cd /d D:\code\go\xp
npm run dev --workspace @ai-share/frontend -- --host 127.0.0.1 --port 5173 1> D:\code\go\xp\runtime-logs\frontend-dev.out.log 2> D:\code\go\xp\runtime-logs\frontend-dev.err.log
