import React from "react";
import '@fortawesome/free-regular-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBriefcase, faGraduationCap, faCertificate } from '@fortawesome/free-solid-svg-icons';
import { VerticalTimeline, VerticalTimelineElement }  from 'react-vertical-timeline-component';
import 'react-vertical-timeline-component/style.min.css';
import '../assets/styles/Timeline.scss'

function Timeline() {
  return (
    <div id="history">
      <div className="items-container">
        <h1>Education & Experience</h1>
        <VerticalTimeline>
          <VerticalTimelineElement
            className="vertical-timeline-element--work"
            date="Oct 2025 - Nov 2025"
            iconStyle={{ background: '#5000ca', color: 'rgb(39, 40, 34)' }}
            icon={<FontAwesomeIcon icon={faBriefcase} />}
          >
            <h3 className="vertical-timeline-element-title">KODACY</h3>
            <h4 className="vertical-timeline-element-subtitle">AI/ML Virtual Intern</h4>
            <p>
              Virtual internship in Artificial Intelligence and Machine Learning
            </p>
            <p><a href="https://drive.google.com/file/d/1AbGk4Yb5ZgP1iVJSo-gkPBuL7d_jV2Hu/view?usp=sharing" target="_blank" rel="noreferrer">View certificate</a></p>
          </VerticalTimelineElement>
          <VerticalTimelineElement
            className="vertical-timeline-element--work"
            date="2023 - 2027"
            iconStyle={{ background: '#5000ca', color: 'rgb(39, 40, 34)' }}
            icon={<FontAwesomeIcon icon={faGraduationCap} />}
          >
            <h3 className="vertical-timeline-element-title">KL University</h3>
            <h4 className="vertical-timeline-element-subtitle">Vaddeswaram, India</h4>
            <p>
              B.Tech in Computer Science and Engineering (currently in 4th year) · CGPA 8.06
            </p>
          </VerticalTimelineElement>
          <VerticalTimelineElement
            className="vertical-timeline-element--work"
            date="Certification"
            iconStyle={{ background: '#5000ca', color: 'rgb(39, 40, 34)' }}
            icon={<FontAwesomeIcon icon={faCertificate} />}
          >
            <h3 className="vertical-timeline-element-title">Unity Certified User: Programmer</h3>
            <h4 className="vertical-timeline-element-subtitle">Unity</h4>
            <p>
              Certified in C# programming and scripting fundamentals in Unity
            </p>
            <p><a href="https://drive.google.com/file/d/1BUlXCWVy__N5SxmM8ShgZ5iTUHf0odQB/view?usp=sharing" target="_blank" rel="noreferrer">View certificate</a></p>
          </VerticalTimelineElement>
          <VerticalTimelineElement
            className="vertical-timeline-element--work"
            date="Certification"
            iconStyle={{ background: '#5000ca', color: 'rgb(39, 40, 34)' }}
            icon={<FontAwesomeIcon icon={faCertificate} />}
          >
            <h3 className="vertical-timeline-element-title">Linguaskill (B1 Level)</h3>
            <h4 className="vertical-timeline-element-subtitle">Cambridge</h4>
            <p>
              English language proficiency assessed at CEFR level B1
            </p>
            <p><a href="https://drive.google.com/file/d/1e9jhh9oKRCOMrl4ftdonj2mz8LaXNqyf/view?usp=sharing" target="_blank" rel="noreferrer">View certificate</a></p>
          </VerticalTimelineElement>
          <VerticalTimelineElement
            className="vertical-timeline-element--work"
            date="2021 - 2023"
            iconStyle={{ background: '#5000ca', color: 'rgb(39, 40, 34)' }}
            icon={<FontAwesomeIcon icon={faGraduationCap} />}
          >
            <h3 className="vertical-timeline-element-title">Narayana Junior College</h3>
            <h4 className="vertical-timeline-element-subtitle">Vijayawada, India</h4>
            <p>
              Intermediate (MPC) · 82.8%
            </p>
          </VerticalTimelineElement>
          <VerticalTimelineElement
            className="vertical-timeline-element--work"
            date="2020 - 2021"
            iconStyle={{ background: '#5000ca', color: 'rgb(39, 40, 34)' }}
            icon={<FontAwesomeIcon icon={faGraduationCap} />}
          >
            <h3 className="vertical-timeline-element-title">Sri Chaitanya Techno School</h3>
            <h4 className="vertical-timeline-element-subtitle">Vijayawada, India</h4>
            <p>
              SSC · 99%
            </p>
          </VerticalTimelineElement>
        </VerticalTimeline>
      </div>
    </div>
  );
}

export default Timeline;