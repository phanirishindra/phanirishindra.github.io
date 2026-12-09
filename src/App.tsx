import React, {useState, useEffect} from "react";
import {
  Main,
  Timeline,
  Expertise,
  Project,
  Contact,
  Navigation,
  Footer,
} from "./components";
import FadeIn from './components/FadeIn';
import useScroll3D from './hooks/useScroll3D';
import { usePrefersReducedMotion } from './utils/motion';
import './index.scss';
import './assets/styles/Effects3D.scss';

function App() {
    const [mode, setMode] = useState<string>('dark');
    const reducedMotion = usePrefersReducedMotion();

    // Sections tip into view in 3D as you scroll (switched off for reduced motion).
    useScroll3D(!reducedMotion);

    const handleModeChange = () => {
        if (mode === 'dark') {
            setMode('light');
        } else {
            setMode('dark');
        }
    }

    useEffect(() => {
        window.scrollTo({top: 0, left: 0, behavior: 'smooth'});
      }, []);

    return (
    <div className={`main-container ${mode === 'dark' ? 'dark-mode' : 'light-mode'}`}>
        <Navigation parentToChild={{mode}} modeChange={handleModeChange}/>
        <FadeIn transitionDuration={700}>
            <Main mode={mode}/>
            <Expertise/>
            <Timeline/>
            <Project/>
            <Contact/>
        </FadeIn>
        <Footer />
    </div>
    );
}

export default App;