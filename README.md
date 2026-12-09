# Phani Rishindra · Portfolio

**Live site: https://phanirishindra.github.io/**

My personal portfolio. I'm a 4th-year B.Tech CSE student at KL University (Vijayawada, India). The site shows my expertise, education and experience, and projects, and has a way to contact me.

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB) ![TypeScript](https://img.shields.io/badge/typescript-%23007ACC.svg?style=for-the-badge&logo=typescript&logoColor=white) ![Three.js](https://img.shields.io/badge/three.js-000000?style=for-the-badge&logo=threedotjs&logoColor=white) ![Sass](https://img.shields.io/badge/Sass-CC6699?style=for-the-badge&logo=sass&logoColor=white)

## Features

- **Interactive 3D hero** built with three.js: a glowing "link graph" globe with data packets crawling along its links, a 3D wave ribbon and a field of stars. The scene follows the mouse, you can drag the globe to spin it, and it sinks away as you scroll.
- **3D tilt cards**: skill and project cards tilt toward the mouse, with a light reflection and layered depth.
- **Scroll-driven 3D transitions**: headings stand up and cards rise into place as you scroll, and timeline cards swing open.
- **Dark and light modes**, responsive layout.

### Performance and accessibility

- The 3D code is a separate download that loads only after the page is shown, and only on devices that can handle it.
- Phones, tablets, small windows, low-end devices and browsers without hardware WebGL 2 get a still picture instead.
- The scene pauses when it's off screen or the tab is hidden, and there's a pause button. It lowers its resolution by itself if the frame rate drops.
- It respects the system's reduced-motion setting.
- Add `?3d=off` to the address to force the still version, or `?3d=on` to force 3D on.

## Projects featured

- [Vectorless RAG System](https://github.com/phanirishindra/vector): RAG with BM25 search and graph-based re-ranking, no vector database
- [Vector-Less: Local LLM RAG](https://github.com/phanirishindra/vector-less): local Qwen model via llama.cpp, zero embeddings
- [Crawl-Prune](https://github.com/phanirishindra/crawl-prune): crawls a site and saves clean Markdown
- [HTML Pruning Dataset Pipeline](https://github.com/phanirishindra/pruning-html): prunes HTML and processes it with the Hugging Face Inference API
- [ZentraaHub Website](https://github.com/phanirishindra/zentraahub): company website with React, Vite and Tailwind CSS

## Run it locally

You need [Node.js](https://nodejs.org/).

```bash
npm install
npm start        # opens http://localhost:3000
```

## Publish updates

```bash
npm run deploy   # builds the site and publishes it to GitHub Pages (gh-pages branch)
```

## Where things are

- `src/components/`: page sections (hero, expertise, timeline, projects, contact)
- `src/three/`: the 3D hero scene
- `src/components/TiltCard.tsx`: the tilting cards
- `src/hooks/useScroll3D.ts`: the scroll effects

## Credits

Based on the open-source [React portfolio template](https://github.com/yujisatojr/react-portfolio-template) by Yuji Sato (MIT License, see `LICENSE`).
