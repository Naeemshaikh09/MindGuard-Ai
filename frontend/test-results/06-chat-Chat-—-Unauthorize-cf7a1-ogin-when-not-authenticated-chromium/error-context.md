# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 06-chat.spec.ts >> Chat — Unauthorized Access >> chat page redirects to login when not authenticated
- Location: tests\e2e\06-chat.spec.ts:140:7

# Error details

```
Error: page.goto: Target page, context or browser has been closed
Call log:
  - navigating to "http://127.0.0.1:3000/chat", waiting until "domcontentloaded"

```

```
Error: browserContext.close: Target page, context or browser has been closed
```