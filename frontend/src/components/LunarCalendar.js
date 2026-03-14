import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, Play, Pause, RotateCcw } from 'lucide-react';
import LunarScene from './LunarScene';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const PHASES = [
  { name: 'New Moon', angle: 0 },
  { name: 'Waxing Crescent', angle: 45 },
  { name: 'First Quarter', angle: 90 },
  { name: 'Waxing Gibbous', angle: 135 },
  { name: 'Full Moon', angle: 180 },
  { name: 'Waning Gibbous', angle: 225 },
  { name: 'Last Quarter', angle: 270 },
  { name: 'Waning Crescent', angle: 315 },
  { name: 'Eclipse', angle: 360 }
];

const LunarCalendar = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentPhaseIndex, setCurrentPhaseIndex] = useState(0);
  const [currentVerse, setCurrentVerse] = useState(null);
  const [verses, setVerses] = useState([]);
  const [audioFile, setAudioFile] = useState(null);
  const [audioFileName, setAudioFileName] = useState(null);
  const [duration, setDuration] = useState(120);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef(null);
  const animationRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchVerses();
  }, []);

  const fetchVerses = async () => {
    try {
      const response = await axios.get(`${API}/verses`);
      setVerses(response.data);
      if (response.data.length > 0) {
        setCurrentVerse(response.data[0]);
      }
    } catch (error) {
      console.error('Error fetching verses:', error);
    }
  };

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (file && file.type === 'audio/mpeg') {
      const url = URL.createObjectURL(file);
      setAudioFile(url);
      setAudioFileName(file.name);
      
      axios.post(`${API}/audio-metadata?filename=${file.name}`)
        .catch(err => console.error('Error saving metadata:', err));
    } else if (file) {
      alert('Please select an MP3 file');
    }
  };

  const startAnimation = () => {
    if (!isPlaying) {
      setIsPlaying(true);
      if (audioRef.current && audioFile) {
        audioRef.current.play();
      }
      
      const phaseInterval = (duration * 1000) / PHASES.length;
      let currentIndex = currentPhaseIndex;
      
      animationRef.current = setInterval(() => {
        currentIndex++;
        if (currentIndex >= PHASES.length) {
          currentIndex = PHASES.length - 1;
          stopAnimation();
          return;
        }
        setCurrentPhaseIndex(currentIndex);
        if (verses[currentIndex]) {
          setCurrentVerse(verses[currentIndex]);
        }
        setProgress((currentIndex / (PHASES.length - 1)) * 100);
      }, phaseInterval);
    }
  };

  const stopAnimation = () => {
    setIsPlaying(false);
    if (audioRef.current) {
      audioRef.current.pause();
    }
    if (animationRef.current) {
      clearInterval(animationRef.current);
    }
  };

  const resetAnimation = () => {
    stopAnimation();
    setCurrentPhaseIndex(0);
    setProgress(0);
    if (verses[0]) {
      setCurrentVerse(verses[0]);
    }
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
    }
    setAudioFile(null);
    setAudioFileName(null);
  };

  const handlePlayPause = () => {
    if (isPlaying) {
      stopAnimation();
    } else {
      startAnimation();
    }
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-void" data-testid="lunar-calendar">
      <div className="absolute inset-0 starfield" />
      
      <LunarScene 
        phase={PHASES[currentPhaseIndex].angle} 
        phaseName={PHASES[currentPhaseIndex].name}
      />

      <motion.div 
        initial={{ opacity: 0, y: -50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1 }}
        className="absolute top-4 md:top-8 left-0 right-0 text-center z-40 px-4"
      >
        <h1 className="text-3xl sm:text-4xl md:text-6xl lg:text-7xl font-bold tracking-widest text-starlight font-cinzel">
          Celestial Scripture
        </h1>
        <p className="text-xs md:text-sm text-muted uppercase tracking-[0.2em] mt-2 font-rajdhani">
          Lunar Calendar Until Eclipse
        </p>
      </motion.div>

      <AnimatePresence mode="wait">
        {currentVerse && (
          <motion.div
            key={currentVerse.phase}
            initial={{ opacity: 0, x: -100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -100 }}
            transition={{ duration: 0.8 }}
            className="absolute top-20 md:top-1/2 left-2 right-2 md:left-8 md:right-auto lg:left-12 md:-translate-y-1/2 max-w-xs md:max-w-md z-40"
            data-testid="verse-card"
          >
            <div className="bg-black/30 backdrop-blur-md border-l-2 border-white/20 p-3 md:p-6 lg:p-8 shadow-xl">
              <p className="text-xs text-accent uppercase tracking-[0.2em] mb-2 md:mb-4 font-rajdhani" data-testid="phase-display">
                {currentVerse.phase}
              </p>
              <p className="text-xs md:text-base lg:text-lg leading-relaxed text-starlight mb-2 md:mb-4 font-rajdhani" data-testid="verse-text">
                "{currentVerse.verse}"
              </p>
              <p className="text-xs md:text-sm text-muted font-space-mono">
                — {currentVerse.reference}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="absolute top-16 md:top-24 left-2 right-2 md:left-4 md:right-4 lg:px-12 z-40">
        <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
          <motion.div 
            className="h-full bg-accent"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
      </div>

      <div className="absolute bottom-4 md:bottom-12 left-0 right-0 z-50 flex flex-col items-center gap-2 md:gap-3 px-2" data-testid="controls">
        {/* File name indicator */}
        {audioFileName && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-black/60 backdrop-blur-md border border-white/20 px-3 md:px-4 py-1.5 md:py-2 rounded-full max-w-xs md:max-w-sm"
          >
            <p className="text-xs md:text-sm text-accent font-rajdhani flex items-center gap-2 truncate">
              <span className="w-2 h-2 bg-accent rounded-full animate-pulse flex-shrink-0"></span>
              <span className="truncate">{audioFileName}</span>
            </p>
          </motion.div>
        )}
        
        {/* Controls */}
        <div className="backdrop-blur-xl bg-black/40 border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.5)] rounded-full px-4 md:px-8 py-3 md:py-4 flex flex-wrap items-center justify-center gap-3 md:gap-6 max-w-full">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-2 md:p-3 rounded-full hover:bg-white/10 transition-colors text-white/80 hover:text-white"
            data-testid="upload-button"
            aria-label="Upload MP3"
          >
            <Upload size={20} className="md:w-6 md:h-6" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/mpeg"
            onChange={handleFileUpload}
            className="hidden"
            data-testid="upload-input"
          />

          <button
            onClick={handlePlayPause}
            disabled={!audioFile}
            className="bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-full p-3 md:p-4 transition-all duration-300 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
            data-testid="play-button"
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause size={24} className="md:w-7 md:h-7" /> : <Play size={24} className="md:w-7 md:h-7" />}
          </button>

          <button
            onClick={resetAnimation}
            className="p-2 md:p-3 rounded-full hover:bg-white/10 transition-colors text-white/80 hover:text-white"
            data-testid="reset-button"
            aria-label="Reset"
          >
            <RotateCcw size={20} className="md:w-6 md:h-6" />
          </button>

          <div className="flex items-center gap-2 md:gap-3 ml-0 md:ml-4">
            <span className="text-xs md:text-sm text-white/60 font-rajdhani hidden sm:inline">Duration:</span>
            <input
              type="range"
              min="30"
              max="300"
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              className="w-20 md:w-32 accent-accent"
              data-testid="duration-slider"
            />
            <span className="text-xs md:text-sm text-white font-rajdhani w-10 md:w-12">{duration}s</span>
          </div>
        </div>
      </div>

      {audioFile && (
        <audio ref={audioRef} src={audioFile} loop />
      )}
    </div>
  );
};

export default LunarCalendar;
