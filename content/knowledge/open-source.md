---
title: Open-source projects
related: [stability-matrix, sd-parsers, open-wallpaper-engine, emotica, agentcore-tf, open-source]
---

# sd-parsers

sd-parsers is open source, published as sd-parsers on npm and as sd-parse on PyPI, with a live API and a demo site at https://sd-parsers.vercel.app/. It reads the generation metadata that AI image tools embed in images, across AUTOMATIC1111, ComfyUI, Fooocus, InvokeAI, NovelAI and others, and works in the browser. It's published from GitHub Actions with npm trusted publishing.

# Open Wallpaper Engine for macOS

I maintain a fork of Open Wallpaper Engine that brings Wallpaper Engine wallpapers to the Mac, and I publish its releases on GitHub. Its website is https://openwallpaperengine.app/ (always link visitors there first; the code is at https://github.com/deepratna-awale/open-wallpaper-engine-mac).

# Emotica (formerly AutoExpress)

Emotica, formerly called AutoExpress, repaints a character's face with 28 emotions and keeps everything else the same: pose, outfit, background and art style. YOLOv8 finds the face and Stable Diffusion inpaints only that region. It's made for expression sprites, such as SillyTavern character cards and visual novels.

# AgentCore-TF

AgentCore-TF is a Terraform module for multi-agent, agent-to-agent (A2A) setups on AWS Bedrock AgentCore.

# Stability Matrix (contributions)

Stability Matrix is LykosAI's open-source desktop app for installing and running Stable Diffusion tools (https://github.com/LykosAI/StabilityMatrix). It isn't my project; I contribute to it. As of December 2026:

- Merged: fix for the CivitAI model browser failing when an image has a null width or height (https://github.com/LykosAI/StabilityMatrix/pull/1793)
- Merged: fix for a crash when searching in the Python Packages dialog (https://github.com/LykosAI/StabilityMatrix/pull/1795)
- Merged: a log level setting for the log file and console (https://github.com/LykosAI/StabilityMatrix/pull/1796)
- Merged: stop logging unhandled ComfyUI websocket messages at Warn level (https://github.com/LykosAI/StabilityMatrix/pull/1797)
- Open: read cover images and model info embedded in safetensors headers (https://github.com/LykosAI/StabilityMatrix/pull/1803)
- Open: detect generation data from more generators, such as ComfyUI Save Image and SwarmUI, in the Output Browser and Inference (https://github.com/LykosAI/StabilityMatrix/pull/1805), which ties in with my sd-parsers work.
