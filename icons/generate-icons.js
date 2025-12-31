const fs = require('fs');
const { createCanvas } = require('canvas');

function createIcon(size) {
  try {
    const canvas = createCanvas(size, size);
    const ctx = canvas.getContext('2d');
    
    // Gradient background
    const gradient = ctx.createLinearGradient(0, 0, size, size);
    gradient.addColorStop(0, '#6366f1');
    gradient.addColorStop(1, '#3b82f6');
    
    // Main circle
    ctx.beginPath();
    ctx.arc(size/2, size/2, size * 0.44, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();
    
    // Inner ring
    ctx.beginPath();
    ctx.arc(size/2, size/2, size * 0.31, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = size * 0.03;
    ctx.stroke();
    
    // Center dot
    ctx.beginPath();
    ctx.arc(size/2, size/2, size * 0.09, 0, Math.PI * 2);
    ctx.fillStyle = 'white';
    ctx.fill();
    
    // Dial dots
    const dotRadius = size * 0.047;
    const ringRadius = size * 0.31;
    for (let i = 0; i < 6; i++) {
      const angle = (i * 60 - 90) * Math.PI / 180;
      const x = size/2 + Math.cos(angle) * ringRadius;
      const y = size/2 + Math.sin(angle) * ringRadius;
      ctx.beginPath();
      ctx.arc(x, y, dotRadius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.fill();
    }
    
    const buffer = canvas.toBuffer('image/png');
    fs.writeFileSync(`icon${size}.png`, buffer);
    console.log(`Created icon${size}.png`);
  } catch (e) {
    console.error(`Failed to create icon${size}:`, e.message);
  }
}

[16, 48, 128].forEach(createIcon);
