import React from 'react';
import { Undo, Redo, Download, ZoomIn, ZoomOut, Maximize } from 'lucide-react';
import { useEditorStore } from '../store/useEditorStore';
import Konva from 'konva';

export const Topbar = () => {
  const { undo, redo, historyStep, history, stageScale, setStageScale, isCollageMode, setCollageMode, selectImage } = useEditorStore();
  const [exportFormat, setExportFormat] = React.useState('image/png');
  const [exportQuality, setExportQuality] = React.useState(1);

  const handleExport = () => {
    selectImage(null); 
    
    setTimeout(() => {
      const stage = document.querySelector('canvas');
      if (stage) {
        let url;
        let extension = exportFormat.split('/')[1];

        if (exportFormat === 'image/svg+xml') {
          const width = stage.width;
          const height = stage.height;
          const dataUrl = stage.toDataURL('image/png', 1.0);
          
          const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
            <image href="${dataUrl}" width="${width}" height="${height}" />
          </svg>`;
          
          const blob = new Blob([svgContent], { type: 'image/svg+xml' });
          url = URL.createObjectURL(blob);
          extension = 'svg';
        } else {
          url = stage.toDataURL(exportFormat, exportQuality);
        }

        const link = document.createElement('a');
        link.download = `edited-image.${extension}`;
        link.href = url;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        if (exportFormat === 'image/svg+xml') {
          URL.revokeObjectURL(url);
        }
      }
    }, 100);
  };

  return (
    <div className="h-14 bg-zinc-950/80 backdrop-blur-md border-b border-zinc-800/80 px-6 flex items-center justify-between shrink-0 z-10 w-full relative shadow-sm">
      <div className="flex items-center gap-8">
        <div className="font-bold tracking-tight text-xl shrink-0 text-zinc-100 flex items-center gap-2">
          <div className="w-6 h-6 bg-indigo-500 rounded-md flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <span className="text-white text-[10px] leading-none mb-[1px]">❖</span>
          </div>
          OMNI<span className="text-zinc-500 font-medium">PRO</span>
        </div>
        
        <div className="flex items-center gap-1 bg-zinc-900/80 border border-zinc-800/80 rounded-md p-1 shadow-sm">
          <button 
            onClick={undo} 
            disabled={historyStep <= 0}
            className="p-1.5 hover:bg-zinc-800 hover:text-zinc-200 disabled:opacity-40 disabled:cursor-not-allowed text-zinc-400 rounded-sm transition-all"
            title="Undo"
          >
            <Undo className="w-4 h-4" />
          </button>
          <div className="w-px h-4 bg-zinc-800 mx-1" />
          <button 
            onClick={redo} 
            disabled={historyStep >= history.length - 1}
            className="p-1.5 hover:bg-zinc-800 hover:text-zinc-200 disabled:opacity-40 disabled:cursor-not-allowed text-zinc-400 rounded-sm transition-all"
            title="Redo"
          >
            <Redo className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-3 bg-zinc-900/80 rounded-md px-2 py-1.5 border border-zinc-800/80 shadow-sm">
        <button onClick={() => setStageScale(Math.max(0.1, stageScale - 0.1))} className="p-1 hover:bg-zinc-800 rounded-sm text-zinc-400 hover:text-zinc-200 transition-colors">
           <ZoomOut className="w-[14px] h-[14px]" />
        </button>
        <span className="text-xs font-medium w-12 text-center text-zinc-300 tabular-nums tracking-wide">{Math.round(stageScale * 100)}%</span>
        <button onClick={() => setStageScale(Math.min(3, stageScale + 0.1))} className="p-1 hover:bg-zinc-800 rounded-sm text-zinc-400 hover:text-zinc-200 transition-colors">
           <ZoomIn className="w-[14px] h-[14px]" />
        </button>
        
        <div className="w-px h-4 bg-zinc-800 mx-1" />
        
        <label className="flex items-center gap-2 cursor-pointer px-1.5 py-1 hover:bg-zinc-800 rounded-sm transition-colors group">
           <input 
             type="checkbox" 
             checked={isCollageMode} 
             onChange={(e) => setCollageMode(e.target.checked)} 
             className="accent-indigo-500 rounded-sm border-zinc-700 bg-zinc-900" 
           />
           <span className="text-[11px] font-medium tracking-wide text-zinc-400 group-hover:text-zinc-300 select-none">Collage Mode</span>
        </label>
      </div>

      <div className="flex items-center justify-end gap-3">
        <div className="flex items-center bg-zinc-900/80 border border-zinc-800/80 rounded-md overflow-hidden shadow-sm p-1">
          <select 
            value={exportFormat}
            onChange={(e) => setExportFormat(e.target.value)}
            className="text-xs bg-transparent text-zinc-300 px-2 py-1 outline-none transition-colors cursor-pointer hover:bg-zinc-800 rounded-sm"
          >
            <option value="image/png">PNG</option>
            <option value="image/jpeg">JPG</option>
            <option value="image/webp">WEBP</option>
            <option value="image/svg+xml">SVG</option>
          </select>
          
          {exportFormat !== 'image/png' && exportFormat !== 'image/svg+xml' && (
            <>
              <div className="w-px h-3 bg-zinc-800 mx-1" />
              <select 
                value={exportQuality}
                onChange={(e) => setExportQuality(Number(e.target.value))}
                className="text-xs bg-transparent text-zinc-300 px-2 py-1 outline-none transition-colors cursor-pointer hover:bg-zinc-800 rounded-sm"
              >
                <option value={1}>100%</option>
                <option value={0.9}>90%</option>
                <option value={0.8}>80%</option>
                <option value={0.6}>60%</option>
              </select>
            </>
          )}
        </div>
        
        <button 
          onClick={handleExport}
          className="text-[13px] tracking-wide font-medium px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md transition-colors shadow-sm flex items-center gap-2"
        >
          <Download className="w-3.5 h-3.5" />
          Export
        </button>
      </div>
    </div>
  );
};
