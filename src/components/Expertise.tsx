import React from "react";
import '@fortawesome/free-regular-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faReact, faUnity, faPython } from '@fortawesome/free-brands-svg-icons';
import Chip from '@mui/material/Chip';
import TiltCard from './TiltCard';
import '../assets/styles/Expertise.scss';

const labelsFirst = [
    "React",
    "TypeScript",
    "JavaScript",
    "HTML5",
    "CSS3",
    "Tailwind CSS",
    "Vite",
    "Git",
    "GitHub"
];

const labelsSecond = [
    "Python",
    "Playwright",
    "BeautifulSoup",
    "BM25 search",
    "llama.cpp",
    "Hugging Face",
    "Qwen"
];

const labelsThird = [
    "C",
    "Python",
    "SQL",
    "C#",
    "Unity"
];

function Expertise() {
    return (
    <div className="container" id="expertise">
        <div className="skills-container">
            <h1>Expertise</h1>
            <div className="skills-grid">
                <TiltCard className="skill" maxTilt={7}>
                    <FontAwesomeIcon icon={faReact} size="3x"/>
                    <h3>Web Development</h3>
                    <p>I build responsive web apps with React and TypeScript. I contributed to ZentraaHub, a company website built with Vite, Tailwind CSS and shadcn/ui, and manage my projects with Git and GitHub.</p>
                    <div className="flex-chips">
                        <span className="chip-title">Tech stack:</span>
                        {labelsFirst.map((label, index) => (
                            <Chip key={index} className='chip' label={label} />
                        ))}
                    </div>
                </TiltCard>

                <TiltCard className="skill" maxTilt={7}>
                    <FontAwesomeIcon icon={faPython} size="3x"/>
                    <h3>AI/ML & RAG Pipelines</h3>
                    <p>I build Python pipelines that crawl websites, clean HTML into Markdown and retrieve answers without a vector database. I completed a 30-day AI/ML virtual internship with KODACY.</p>
                    <div className="flex-chips">
                        <span className="chip-title">Tech stack:</span>
                        {labelsSecond.map((label, index) => (
                            <Chip key={index} className='chip' label={label} />
                        ))}
                    </div>
                </TiltCard>

                <TiltCard className="skill" maxTilt={7}>
                    <FontAwesomeIcon icon={faUnity} size="3x"/>
                    <h3>Programming & Game Development</h3>
                    <p>My foundations are in C, Python and SQL. I hold the Unity Certified User: Programmer certification, which covers scripting gameplay in C# with Unity.</p>
                    <div className="flex-chips">
                        <span className="chip-title">Tech stack:</span>
                        {labelsThird.map((label, index) => (
                            <Chip key={index} className='chip' label={label} />
                        ))}
                    </div>
                </TiltCard>
            </div>
        </div>
    </div>
    );
}

export default Expertise;