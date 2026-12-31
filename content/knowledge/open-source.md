---
title: Open-source projects
related: [stability-matrix, sd-parsers, open-wallpaper-engine, emotica, 3t-chat, terminal-portfolio, taes-2, eda-assist, image-tools, sdmux, shotwright, polar-image-inspector, civitai-bulk-downloader, open-source]
---

Everything public on my GitHub (https://github.com/deepratna-awale) is open source, including this site (3T Chat) and my terminal portfolio. Only my day job at Nasdaq and my SaaS, InstaEmbroid, are private.

# sd-parsers

sd-parsers is open source, published as sd-parsers on npm and as sd-parse on PyPI, with a live API and a demo site at https://sd-parsers.vercel.app/. It reads the generation metadata that AI image tools embed in images, across AUTOMATIC1111, ComfyUI, Fooocus, InvokeAI, NovelAI and others, and works in the browser. It's published from GitHub Actions with npm trusted publishing.

# Open Wallpaper Engine for macOS

I maintain a fork of Open Wallpaper Engine that brings Wallpaper Engine wallpapers to the Mac, and I publish its releases on GitHub. Its website is https://openwallpaperengine.app/ (always link visitors there first; the code is at https://github.com/deepratna-awale/open-wallpaper-engine-mac).

# Emotica (formerly AutoExpress)

Emotica, formerly called AutoExpress, repaints a character's face with 28 emotions and keeps everything else the same: pose, outfit, background and art style. YOLOv8 finds the face and Stable Diffusion inpaints only that region. It's made for expression sprites, such as SillyTavern character cards and visual novels.


# Stability Matrix (contributions)

Stability Matrix is LykosAI's open-source desktop app for installing and running Stable Diffusion tools (https://github.com/LykosAI/StabilityMatrix). It isn't my project; I contribute to it. As of December 2026:

- Merged: fix for the CivitAI model browser failing when an image has a null width or height (https://github.com/LykosAI/StabilityMatrix/pull/1793)
- Merged: fix for a crash when searching in the Python Packages dialog (https://github.com/LykosAI/StabilityMatrix/pull/1795)
- Merged: a log level setting for the log file and console (https://github.com/LykosAI/StabilityMatrix/pull/1796)
- Merged: stop logging unhandled ComfyUI websocket messages at Warn level (https://github.com/LykosAI/StabilityMatrix/pull/1797)
- Open: read cover images and model info embedded in safetensors headers (https://github.com/LykosAI/StabilityMatrix/pull/1803)
- Open: detect generation data from more generators, such as ComfyUI Save Image and SwarmUI, in the Output Browser and Inference (https://github.com/LykosAI/StabilityMatrix/pull/1805), which ties in with my sd-parsers work.

# More projects on GitHub

- T.E.A.S 2 (https://github.com/deepratna-awale/TAES2): the LLM-era rebuild of T.A.E.S, my answer-grading system from RGCER. It evaluates theory answers with GPT, Claude, Gemini or local models through Ollama, uses RAG, stores data in Postgres, parses question papers from PDF and DOCX, and runs in Docker with a Gradio UI. The story runs from classic NLP (T.A.E.S) to LLMs and RAG (T.E.A.S 2) to the agents I build today.
- EDA-Assist (https://github.com/deepratna-awale/EDA-Assist): a 2024 multi-agent workflow on LangChain and LangGraph that automates repetitive exploratory data analysis.
- Image Tools (https://imagetools.top): free browser image tools (background removal, sky swap, resize, passport photos) with a Next.js front end and a FastAPI service, self-hostable with Docker.
- sdmux (https://pypi.org/project/sdmux/): one Python client for every local Stable Diffusion backend, with checkpoint and LoRA identification from safetensors headers.
- shotwright (https://github.com/deepratna-awale/shotwright): plans, runs and stitches long videos across open-weight video diffusion models, in early development.
- Polar Image Inspector (https://github.com/deepratna-awale/Polar-Image-Inspector): a PyQt5 viewer for Wamos II polar radar images, from my Master's capstone.
- CivitAI bulk downloader (https://github.com/deepratna-awale/civitai-bulk-downloader): a CLI for parallel model downloads.

# InstaEmbroid

InstaEmbroid (https://instaembroid.com) is my SaaS: Canada's first online auto-digitizing service. You upload a picture (PNG, JPG, SVG or PDF, such as a logo, a cartoon or a pet portrait), pick your embroidery machine and hoop, choose threads, and download a file your machine can stitch, in about a minute. It exports PES, JEF, DST, EXP, VP3 and XXX, works with Janome, Elna, Brother, Baby Lock, Singer, Husqvarna Viking, Pfaff, Bernina and any machine that reads DST, and runs in the browser on Mac, PC and phone, so nobody needs digitizing software. New accounts can try it free. Its code is private, so I don't discuss how it is built.
