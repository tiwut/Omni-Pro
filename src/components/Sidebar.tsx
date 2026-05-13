import React, { useCallback, useRef } from 'react';
import { useDropzone } from 'react-dropzone';
import { Download, Undo, Redo, ImagePlus, Type, TypeIcon, Settings2, Trash2, Scissors, Crop, Wand2, Eraser as EraserIcon, PenTool, Square, Circle as CircleIcon, Pointer, Grid, Copy } from 'lucide-react';
import { useEditorStore, defaultFilters } from '../store/useEditorStore';
import { processImageFile } from '../lib/fileHandler';
import { generateId } from '../lib/utils';
import { removeBackground } from '@imgly/background-removal';
import { Accordion } from './ui/Accordion';

export const Sidebar = () => {
  const { 
    addImage, selectedId, images, removeImage, duplicateImage,
    tool, setTool, cropMode, setCropMode, showGrid, setShowGrid 
  } = useEditorStore();

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    for (const file of acceptedFiles) {
      const { url, metadata } = await processImageFile(file);
      
      const img = new Image();
      img.src = url;
      img.onload = () => {
        let width = img.width;
        let height = img.height;
        
        
        const maxDim = 600;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width *= ratio;
          height *= ratio;
        }

        addImage({
          id: generateId(),
          type: 'image',
          url,
          originalUrl: url,
          x: 50,
          y: 50,
          width,
          height,
          rotation: 0,
          filters: { ...defaultFilters },
          metadata: metadata || {}
        });
      };
    }
  }, [addImage]);

  const { getRootProps, getInputProps } = useDropzone({ onDrop, accept: { 'image/*': ['.jpg', '.jpeg', '.png', '.gif', '.raw', '.avif', '.webp', '.tiff', '.svg', '.heic', '.psd', '.bmp', '.cr2', '.nef', '.orf', '.exr', '.flif', '.bpg', '.dicom'] } });

  const handleAddText = () => {
    addImage({
      id: generateId(),
      url: '',
      originalUrl: '',
      x: 100,
      y: 100,
      width: 200,
      height: 50,
      rotation: 0,
      isText: true,
      text: 'Double click to edit',
      color: '#ffffff',
      fontSize: 48,
      filters: { ...defaultFilters }
    });
  };

  const [isRemovingBg, setIsRemovingBg] = React.useState(false);

  const handleRemoveBackground = async () => {
    if (!selectedId) return;
    const selectedImage = images.find(img => img.id === selectedId);
    if (!selectedImage || selectedImage.isText) return;

    setIsRemovingBg(true);
    try {
      const imgBlob = await fetch(selectedImage.url).then(r => r.blob());
      const resBlob = await removeBackground(imgBlob);
      const newUrl = URL.createObjectURL(resBlob);
      
      
      const store = useEditorStore.getState();
      store.saveHistory();
      store.updateImage(selectedId, { url: newUrl });
    } catch (e) {
      console.error('Failed to remove background', e);
      alert('Failed to remove background. Ensure the image is valid.');
    } finally {
      setIsRemovingBg(false);
    }
  };

  const toolsList = [
    { id: 'select', icon: Pointer, label: 'Select' },
    { id: 'crop', icon: Crop, label: 'Crop', requiresImage: true },
    { id: 'magic-wand', icon: Wand2, label: 'Wand', requiresImage: true },
    { id: 'eraser', icon: EraserIcon, label: 'Eraser', requiresImage: true },
    { id: 'pen', icon: PenTool, label: 'Draw' },
    { id: 'rect', icon: Square, label: 'Rect' },
    { id: 'circle', icon: CircleIcon, label: 'Circle' }
  ];

  return (
    <div className="w-64 bg-zinc-950/80 backdrop-blur-md border-r border-zinc-800/80 p-5 flex flex-col gap-2 text-zinc-100 shadow-sm z-10 shrink-0 overflow-y-auto">
      
      <Accordion title="Import Media">
        <div {...getRootProps()} className="border border-dashed border-zinc-700/80 bg-zinc-900/50 rounded-lg p-5 text-center cursor-pointer hover:border-indigo-500 hover:bg-indigo-500/5 transition-all group shadow-sm">
          <input {...getInputProps()} />
          <ImagePlus className="w-6 h-6 mx-auto mb-2 text-zinc-500 group-hover:text-indigo-400 transition-colors" />
          <p className="text-xs font-semibold text-zinc-300 group-hover:text-zinc-200">Upload Image</p>
          <p className="text-[10px] text-zinc-500 mt-1">PNG, JPG, SVG, RAW</p>
        </div>
      </Accordion>

      <Accordion title="Tools">
        <div className="grid grid-cols-2 gap-2">
          {toolsList.map(t => {
             const Icon = t.icon;
             const isSelected = tool === t.id;
             const disabled = t.requiresImage && (!selectedId || images.find(i => i.id === selectedId)?.isText);
             
             return (
               <button 
                 key={t.id}
                 onClick={() => setTool(t.id as any)}
                 disabled={disabled}
                 className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-[11px] font-semibold transition-all border shadow-sm disabled:opacity-40 disabled:cursor-not-allowed ${isSelected ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400' : 'bg-zinc-900/80 border-zinc-800/80 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'}`}
               >
                 <Icon className="w-3.5 h-3.5" />
                 {t.label}
               </button>
             );
          })}
          
          <button 
            onClick={handleAddText} 
            className="flex items-center gap-2.5 px-3 py-2 bg-zinc-900/80 hover:bg-zinc-800 rounded-md text-[11px] font-semibold text-zinc-400 hover:text-zinc-200 transition-all border border-zinc-800/80 shadow-sm"
          >
            <TypeIcon className="w-3.5 h-3.5" /> Text
          </button>
        </div>

        <div className="pt-2 space-y-2">
            <button 
                onClick={() => setShowGrid(!showGrid)}
                className={`w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md text-xs font-semibold transition-all border shadow-sm ${showGrid ? 'bg-zinc-800/80 border-zinc-700 text-zinc-200' : 'bg-zinc-900/80 hover:bg-zinc-800 text-zinc-400 border-zinc-800/80'}`}
            >
            <Grid className="w-4 h-4 text-current opacity-70" />
            <span>{showGrid ? 'Hide Grid' : 'Show Grid'}</span>
            </button>

            <button 
                onClick={handleRemoveBackground} 
                disabled={!selectedId || isRemovingBg || images.find(i => i.id === selectedId)?.isText}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 bg-gradient-to-r from-indigo-600/10 to-purple-600/10 hover:from-indigo-600/20 hover:to-purple-600/20 disabled:opacity-40 disabled:cursor-not-allowed rounded-md text-xs font-semibold text-zinc-300 transition-all border border-indigo-500/20 shadow-sm"
            >
            {isRemovingBg ? (
                <div className="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
            ) : (
                <Scissors className="w-4 h-4 text-indigo-400" />
            )}
            <span>{isRemovingBg ? 'Processing...' : 'AI BG Removal'}</span>
            </button>
        </div>
      </Accordion>
      
      <div className="mt-auto">
        <Accordion title="Selection Options" defaultExpanded={false}>
          <button 
            onClick={() => selectedId && duplicateImage(selectedId)} 
            disabled={!selectedId}
            className="w-full flex items-center gap-2.5 px-3 py-2 bg-zinc-900/80 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 disabled:opacity-40 disabled:cursor-not-allowed rounded-md text-xs font-medium transition-all border border-zinc-800/80 shadow-sm"
          >
            <Copy className="w-3.5 h-3.5 opacity-70" />
            <span>Duplicate Layer</span>
          </button>
          
          <button 
            onClick={() => selectedId && removeImage(selectedId)} 
            disabled={!selectedId}
            className="w-full flex items-center gap-2.5 px-3 py-2 bg-red-500/5 text-red-500/80 hover:bg-red-500/10 hover:text-red-500 disabled:opacity-40 disabled:cursor-not-allowed rounded-md text-xs font-medium transition-all border border-red-500/20 shadow-sm"
          >
            <Trash2 className="w-3.5 h-3.5 opacity-70" />
            <span>Delete Selection</span>
          </button>
        </Accordion>
      </div>
    </div>
  );
};
