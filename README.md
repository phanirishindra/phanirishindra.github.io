# Developer Portfolio Template 🚀

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB) ![Node.js](https://img.shields.io/badge/Node%20js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white) ![npm](https://img.shields.io/badge/npm-CB3837?style=for-the-badge&logo=npm&logoColor=white) ![TypeScript](https://img.shields.io/badge/typescript-%23007ACC.svg?style=for-the-badge&logo=typescript&logoColor=white) ![JavaScript](https://img.shields.io/badge/JavaScript-323330?style=for-the-badge&logo=javascript&logoColor=F7DF1E) ![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white) ![Sass](https://img.shields.io/badge/Sass-CC6699?style=for-the-badge&logo=sass&logoColor=white)

## What is this?

This simple portfolio template is designed to showcase your past projects, career history, skill sets, and more.

View the [Demo](https://yujisatojr.github.io/react-portfolio-template/).

**This template is free to use, and no attribution is required.** You can fork or download this repository to customize it for your own use. Please don't forget to leave a ⭐ if you like this portfolio!

![screenshot](./src/assets//images/screenshot.png)

## Features

✅ Open source (free to use, no attribution required)  
✅ Responsive design & mobile-friendly  
✅ Supports both dark and light modes  
✅ Highly customizable multi-component layout  
✅ Built with modern technologies (React, TypeScript, JavaScript, and SCSS)  
✅ Interactive 3D hero, tilting cards and 3D scroll transitions (three.js)  

## 3D effects

- **Hero scene**: a glowing "link graph" globe, with data packets crawling along its links, floats over a 3D version of the purple wave artwork and a field of stars. The scene follows the mouse, you can drag the globe to spin it, and it sinks away as you scroll down.
- **Tilt cards**: skill and project cards tilt toward the mouse, with a soft light reflection and layers that float at different depths.
- **Scroll transitions**: section headings stand up and cards rise into place in 3D as you scroll. Timeline cards swing open like doors.

Performance and accessibility:

- The 3D code is a separate download that loads only after the page is shown, and only on computers that can handle it. Phones, tablets, small windows, low-end devices and browsers without hardware-accelerated WebGL 2 get a still picture instead.
- The scene stops drawing when it is scrolled out of view, when the browser tab is hidden, or when you press the pause button at the bottom right of the hero. It lowers its resolution by itself if the frame rate drops.
- If your system asks for reduced motion (Windows: Settings > Accessibility > Visual effects > Animation effects off), the 3D animations are switched off.
- Add `?3d=off` to the address (for example `http://localhost:3000/?3d=off`) to always show the still version, or `?3d=on` to force the 3D scene on.

The 3D scene is in `src/three/`, the hero background in `src/components/Hero3D.tsx`, the tilt cards in `src/components/TiltCard.tsx` and the scroll effects in `src/hooks/useScroll3D.ts`.

## Quick Setup

1. Ensure you have [Node.js](https://nodejs.org/) installed. Check your installation by running:

    ```bash
    node -v
    ```

2. In the project directory, install dependencies:

    ```bash
    npm install
    ```

3. Start the development server:

    ```bash
    npm start
    ```

4. Open [http://localhost:3000](http://localhost:3000) to view the app in the browser.

5. Customize the template by navigating to the `/src/components` directory. Modify texts, pictures, and other information as needed.

The page will reload if you make edits, and you will see any lint errors in the console.

If you are interested in creating a mockup image like the ones from the personal projects section, I recommend [Genmoo](https://gemoo.com/tools/browser-mockup-generator/). This website lets you generate sleek looking browser mockups for free.

## Deployment

You can choose your preferred service (e.g., [Netlify](https://www.netlify.com/), [Render](https://render.com/), [Heroku](https://www.heroku.com/)) for deployment. One of the easiest ways to host this portfolio is using GitHub Pages. Follow the instructions below for a production deploy.

1. **Set Up GitHub Repository**

    Create a new repository on GitHub for your portfolio app.

2. **Configure `package.json`**

    Edit the following properties in your `package.json` file:

    ```json
    {
        "homepage": "https://yourusername.github.io/your-repo-name",
        "scripts": {
            "predeploy": "npm run build",
            "deploy": "gh-pages -d build",
            ...
        }
    }
    ```

    Replace `yourusername` with your GitHub username and `your-repo-name` with the name of your GitHub repository.

3. **Deploy to GitHub Pages**

    Run the following command to deploy your app:

    ```bash
    npm run deploy
    ```

4. **Access Your Deployed App**

    After successfully deploying, you can access your app at `https://yourusername.github.io/your-repo-name`.