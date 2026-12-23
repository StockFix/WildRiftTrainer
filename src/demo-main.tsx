import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { SourceBuildMakerRedesign } from './SourceBuildMakerRedesign';
import './app.css';

createRoot(document.getElementById('root')!).render(<StrictMode><SourceBuildMakerRedesign /></StrictMode>);