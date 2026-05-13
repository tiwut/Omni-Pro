export const applyMagicWand = async (imageUrl: string, localX: number, localY: number, tolerance: number): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    if (!imageUrl.startsWith('data:') && !imageUrl.startsWith('blob:')) { img.crossOrigin = 'Anonymous'; }
    img.onerror = () => resolve(imageUrl);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(imageUrl);
      
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      
      const startX = Math.floor(localX);
      const startY = Math.floor(localY);
      
      if (startX < 0 || startX >= canvas.width || startY < 0 || startY >= canvas.height) {
        return resolve(imageUrl);
      }

      const startIdx = (startY * canvas.width + startX) * 4;
      const startR = data[startIdx];
      const startG = data[startIdx + 1];
      const startB = data[startIdx + 2];
      const startA = data[startIdx + 3];

      if (startA === 0) return resolve(imageUrl);

      const colorDist = (r: number, g: number, b: number) => {
        return Math.max(Math.abs(r - startR), Math.abs(g - startG), Math.abs(b - startB));
      };

      const queueX = new Int32Array(canvas.width * canvas.height);
      const queueY = new Int32Array(canvas.width * canvas.height);
      let head = 0;
      let tail = 0;
      
      queueX[tail] = startX;
      queueY[tail] = startY;
      tail++;

      const visited = new Uint8Array(canvas.width * canvas.height);
      
      while (head < tail) {
        const x = queueX[head];
        const y = queueY[head];
        head++;
        
        const vIdx = y * canvas.width + x;
        
        visited[vIdx] = 1;

        const idx = vIdx * 4;
        if (data[idx + 3] === 0) continue;
        
        if (colorDist(data[idx], data[idx + 1], data[idx + 2]) <= tolerance) {
          data[idx + 3] = 0; 
          if (x + 1 < canvas.width && !visited[y * canvas.width + (x + 1)]) { visited[y * canvas.width + (x + 1)] = 1; queueX[tail] = x + 1; queueY[tail] = y; tail++; }
          if (x - 1 >= 0 && !visited[y * canvas.width + (x - 1)]) { visited[y * canvas.width + (x - 1)] = 1; queueX[tail] = x - 1; queueY[tail] = y; tail++; }
          if (y + 1 < canvas.height && !visited[(y + 1) * canvas.width + x]) { visited[(y + 1) * canvas.width + x] = 1; queueX[tail] = x; queueY[tail] = y + 1; tail++; }
          if (y - 1 >= 0 && !visited[(y - 1) * canvas.width + x]) { visited[(y - 1) * canvas.width + x] = 1; queueX[tail] = x; queueY[tail] = y - 1; tail++; }
        }
      }

      ctx.putImageData(imageData, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
    img.src = imageUrl;
  });
};

export const applyDestructiveCrop = async (imageUrl: string, cropX: number, cropY: number, cropW: number, cropH: number, displayW: number, displayH: number): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    if (!imageUrl.startsWith('data:') && !imageUrl.startsWith('blob:')) { img.crossOrigin = 'Anonymous'; }
    img.onerror = () => resolve(imageUrl);
    img.onload = () => {
      if (cropW <= 0 || cropH <= 0 || displayW <= 0 || displayH <= 0) {
        return resolve(imageUrl);
      }
      const scaleX = img.width / displayW;
      const scaleY = img.height / displayH;
      
      const naturalX = cropX * scaleX;
      const naturalY = cropY * scaleY;
      const naturalW = cropW * scaleX;
      const naturalH = cropH * scaleY;

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, naturalW);
      canvas.height = Math.max(1, naturalH);
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(imageUrl);
      
      ctx.drawImage(img, naturalX, naturalY, naturalW, naturalH, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/png'));
    };
    img.src = imageUrl;
  });
};

export const applyEraserStroke = async (imageUrl: string, points: number[], size: number, originalW: number, originalH: number): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    if (!imageUrl.startsWith('data:') && !imageUrl.startsWith('blob:')) { img.crossOrigin = 'Anonymous'; }
    img.onerror = () => resolve(imageUrl);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = originalW;
      canvas.height = originalH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(imageUrl);
      
      ctx.drawImage(img, 0, 0, originalW, originalH);
      
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = size * (originalW / img.width); 
      
      ctx.beginPath();
      ctx.moveTo(points[0], points[1]);
      if (points.length === 2) {
        ctx.lineTo(points[0] + 0.1, points[1]);
      } else {
        for (let i = 2; i < points.length; i += 2) {
          ctx.lineTo(points[i], points[i + 1]);
        }
      }
      ctx.stroke();
      
      resolve(canvas.toDataURL('image/png'));
    };
    img.src = imageUrl;
  });
};
