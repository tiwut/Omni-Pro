import heic2any from 'heic2any';
import exifr from 'exifr';

export const processImageFile = async (file: File): Promise<{ url: string; metadata: any }> => {
  let blob: Blob = file;

  
  if (file.name.toLowerCase().endsWith('.heic') || file.name.toLowerCase().endsWith('.heif')) {
    try {
      const converted = await heic2any({
        blob: file,
        toType: 'image/jpeg',
        quality: 0.9,
      });
      blob = Array.isArray(converted) ? converted[0] : converted;
    } catch (e) {
      console.error('HEIC conversion failed:', e);
    }
  }

  
  

  const url = URL.createObjectURL(blob);
  
  let metadata = null;
  try {
    metadata = await exifr.parse(file);
  } catch (e) {
    console.error('Failed to parse EXIF metadata:', e);
  }

  return { url, metadata };
};
