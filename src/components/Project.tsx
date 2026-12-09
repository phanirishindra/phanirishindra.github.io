import React from "react";
import proj_vector from '../assets/images/proj-vector.png';
import proj_vectorless from '../assets/images/proj-vectorless.png';
import proj_crawl from '../assets/images/proj-crawl.png';
import proj_pruning from '../assets/images/proj-pruning.png';
import proj_zentraa from '../assets/images/proj-zentraa.png';
import TiltCard from './TiltCard';
import '../assets/styles/Project.scss';

function Project() {
    return(
    <div className="projects-container" id="projects">
        <h1>Projects</h1>
        <div className="projects-grid">
            <TiltCard className="project">
                <a href="https://github.com/phanirishindra/vector" target="_blank" rel="noreferrer"><img src={proj_vector} className="zoom" alt="Vectorless RAG System" width="100%"/></a>
                <a href="https://github.com/phanirishindra/vector" target="_blank" rel="noreferrer"><h2>Vectorless RAG System</h2></a>
                <p>A Python RAG pipeline that crawls websites, renders JavaScript pages with Playwright, chunks content by page structure and retrieves answers with BM25 search and graph-based re-ranking, with no vector database.</p>
            </TiltCard>
            <TiltCard className="project">
                <a href="https://github.com/phanirishindra/vector-less" target="_blank" rel="noreferrer"><img src={proj_vectorless} className="zoom" alt="Vector-Less: Local LLM RAG" width="100%"/></a>
                <a href="https://github.com/phanirishindra/vector-less" target="_blank" rel="noreferrer"><h2>Vector-Less: Local LLM RAG</h2></a>
                <p>A memory-efficient RAG system that runs a local Qwen model through llama.cpp for crawling, indexing and retrieval, using zero vector embeddings.</p>
            </TiltCard>
            <TiltCard className="project">
                <a href="https://github.com/phanirishindra/crawl-prune" target="_blank" rel="noreferrer"><img src={proj_crawl} className="zoom" alt="Crawl-Prune" width="100%"/></a>
                <a href="https://github.com/phanirishindra/crawl-prune" target="_blank" rel="noreferrer"><h2>Crawl-Prune</h2></a>
                <p>A Python tool that takes a URL, crawls the site's internal pages, prunes junk HTML and saves each page as clean Markdown, keeping tables, code blocks and media links.</p>
            </TiltCard>
            <TiltCard className="project">
                <a href="https://github.com/phanirishindra/pruning-html" target="_blank" rel="noreferrer"><img src={proj_pruning} className="zoom" alt="HTML Pruning Dataset Pipeline" width="100%"/></a>
                <a href="https://github.com/phanirishindra/pruning-html" target="_blank" rel="noreferrer"><h2>HTML Pruning Dataset Pipeline</h2></a>
                <p>Processes a Hugging Face HTML dataset: prunes invisible HTML, sends each page to a model through the Hugging Face Inference API within a Qwen token limit and exports the results as CSV.</p>
            </TiltCard>
            <TiltCard className="project">
                <a href="https://github.com/phanirishindra/zentraahub" target="_blank" rel="noreferrer"><img src={proj_zentraa} className="zoom" alt="ZentraaHub Website" width="100%"/></a>
                <a href="https://github.com/phanirishindra/zentraahub" target="_blank" rel="noreferrer"><h2>ZentraaHub Website</h2></a>
                <p>Worked on the website for ZentraaHub, a technology consulting company, built with React, TypeScript, Vite, Tailwind CSS and shadcn/ui.</p>
            </TiltCard>
        </div>
    </div>
    );
}

export default Project;
