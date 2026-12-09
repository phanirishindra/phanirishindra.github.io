import React from "react";
import GitHubIcon from '@mui/icons-material/GitHub';
import Hero3D from './Hero3D';
import '../assets/styles/Main.scss';

const NAME = 'Phani Rishindra';

interface MainProps {
  mode?: string;
}

function Main({ mode = 'dark' }: MainProps) {
  // Each letter of the name gets its own number, so the letters can flip in one after another.
  let letterIndex = 0;

  return (
    <div className="container">
      <div className="about-section">
        <Hero3D mode={mode === 'light' ? 'light' : 'dark'} />
        <div className="content">
          <div className="social_icons">
            <a href="https://github.com/phanirishindra" target="_blank" rel="noreferrer"><GitHubIcon/></a>
          </div>
          <h1 className="hero-name">
            {/* Screen readers read the plain name; the animated letters are only for show. */}
            <span className="visually-hidden">{NAME}</span>
            <span aria-hidden="true">
              {NAME.split(' ').map((word, wordIndex) => (
                <React.Fragment key={wordIndex}>
                  {wordIndex > 0 && ' '}
                  <span className="hero-name__word">
                    {word.split('').map((letter) => {
                      const index = letterIndex++;
                      return (
                        <span
                          key={index}
                          className="hero-name__char"
                          style={{ '--char-index': index } as React.CSSProperties}
                        >
                          {letter}
                        </span>
                      );
                    })}
                  </span>
                </React.Fragment>
              ))}
            </span>
          </h1>
          <p>4th-year B.Tech CSE student at KL University · Vijayawada, India</p>

          <div className="mobile_social_icons">
            <a href="https://github.com/phanirishindra" target="_blank" rel="noreferrer"><GitHubIcon/></a>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Main;
