import React, { useEffect, useRef, useState } from 'react';

const LunarScene = ({ phase, phaseName }) => {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const [dimensions, setDimensions] = useState({ width: 1920, height: 1080 });

  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        const width = containerRef.current.clientWidth;
        const height = containerRef.current.clientHeight;
        setDimensions({ width, height });
      }
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const width = dimensions.width;
    const height = dimensions.height;

    const drawStarfield = () => {
      ctx.fillStyle = '#020204';
      ctx.fillRect(0, 0, width, height);

      // Draw stars
      const numStars = 200;
      for (let i = 0; i < numStars; i++) {
        const x = Math.random() * width;
        const y = Math.random() * height;
        const radius = Math.random() * 1.5;
        const opacity = Math.random() * 0.8 + 0.2;
        
        ctx.fillStyle = `rgba(255, 255, 255, ${opacity})`;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawMoon = () => {
      const centerX = width / 2;
      const centerY = height / 2;
      const radius = Math.min(width, height) * 0.15; // Responsive radius

      // Moon base
      const gradient = ctx.createRadialGradient(
        centerX - 30,
        centerY - 30,
        20,
        centerX,
        centerY,
        radius
      );
      
      const isEclipse = phaseName === 'Eclipse';
      
      if (isEclipse) {
        gradient.addColorStop(0, '#666666');
        gradient.addColorStop(1, '#222222');
      } else {
        gradient.addColorStop(0, '#F4F4F5');
        gradient.addColorStop(0.7, '#E2E2E2');
        gradient.addColorStop(1, '#9CA3AF');
      }

      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.fill();

      // Moon phase shadow
      if (!isEclipse) {
        const phaseAngle = (phase * Math.PI) / 180;
        const shadowX = Math.cos(phaseAngle) * radius;
        
        ctx.save();
        ctx.translate(centerX, centerY);
        
        ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        ctx.beginPath();
        
        if (phase <= 180) {
          // Waxing phases (shadow on left)
          ctx.ellipse(0, 0, Math.abs(shadowX), radius, 0, 0, Math.PI * 2);
          if (shadowX > 0) {
            ctx.arc(0, 0, radius, Math.PI / 2, -Math.PI / 2, true);
          } else {
            ctx.arc(0, 0, radius, -Math.PI / 2, Math.PI / 2, false);
          }
        } else {
          // Waning phases (shadow on right)
          ctx.ellipse(0, 0, Math.abs(shadowX), radius, 0, 0, Math.PI * 2);
          if (shadowX < 0) {
            ctx.arc(0, 0, radius, -Math.PI / 2, Math.PI / 2, false);
          } else {
            ctx.arc(0, 0, radius, Math.PI / 2, -Math.PI / 2, true);
          }
        }
        
        ctx.fill();
        ctx.restore();
      }

      // Eclipse ring
      if (isEclipse) {
        ctx.strokeStyle = '#FF4500';
        ctx.lineWidth = 8;
        ctx.shadowColor = '#FF4500';
        ctx.shadowBlur = 20;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius + 20, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // Moon glow
      if (!isEclipse) {
        const glowGradient = ctx.createRadialGradient(
          centerX,
          centerY,
          radius,
          centerX,
          centerY,
          radius + 40
        );
        glowGradient.addColorStop(0, 'rgba(253, 224, 71, 0.3)');
        glowGradient.addColorStop(1, 'rgba(253, 224, 71, 0)');
        
        ctx.fillStyle = glowGradient;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius + 40, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    // Draw scene
    drawStarfield();
    drawMoon();

  }, [phase, phaseName, dimensions]);

  return (
    <div ref={containerRef} className="absolute inset-0 z-10">
      <canvas
        ref={canvasRef}
        width={dimensions.width}
        height={dimensions.height}
        className="w-full h-full"
        style={{ imageRendering: 'auto' }}
      />
    </div>
  );
};

export default LunarScene;
