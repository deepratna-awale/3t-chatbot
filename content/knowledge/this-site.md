---
title: How this site works
related: [3t-chat, terminal-portfolio, agents, rag, llm, nextjs]
---

# 3T Chat

This site is 3T Chat, a serverless Next.js app on Vercel. The About page is an agent: it answers as me and decides which views to draw, such as project cards, a timeline, a node graph or live metrics.

# How the agent works

The agent has tools that draw views on the page, a retrieval tool that searches these notes (RAG), and skills it loads only when a question needs them. Live numbers come from the GitHub, npm and PyPI download APIs and from Vercel Web Analytics. The "Show agent trace" button shows every step, the sources it used, and the time and tokens it took.

# My other portfolio

My main portfolio, https://deepratna-awale.dev, is a terminal-style React site on AWS Lightsail, provisioned with Terraform, deployed by GitHub Actions, with an assistant on Amazon Bedrock.
