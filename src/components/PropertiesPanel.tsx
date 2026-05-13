import React, { useState } from 'react';
import { useEditorStore, defaultFilters } from '../store/useEditorStore';
import { GripVertical, Eye, EyeOff, Layers, Merge, AlignLeft, AlignCenter, AlignRight, AlignHorizontalSpaceAround, AlignVerticalSpaceAround, Settings2, FlipHorizontal, FlipVertical } from 'lucide-react';
import Konva from 'konva';
import { applyDestructiveCrop } from '../lib/bgRemovalUtils';
import { Accordion } from './ui/Accordion';

const PropertySlider = ({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void }) => (
  <div className="space-y-2">
    <div className="flex justify-between items-center text-[11px]">
      <label className="text-zinc-400 font-medium tracking-wide">{label}</label>
      <span className="font-mono text-zinc-300 bg-zinc-800/80 px-1.5 py-0.5 rounded-sm tabular-nums text-[10px]">{typeof value === 'number' ? value.toFixed(step && step < 1 ? 2 : 0) : value}</span>
    </div>
    <input 
      type="range" 
      min={min} 
      max={max} 
      step={step || 1}
      value={value || 0} 
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full accent-indigo-500 h-1 bg-zinc-800 rounded-full appearance-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-zinc-200 [&::-webkit-slider-thumb]:rounded-full cursor-pointer hover:[&::-webkit-slider-thumb]:bg-white"
    />
  </div>
);

const ToolPanel = () => {
    const { tool, toolOptions, setToolOptions, canvasBgColor, setCanvasBgColor, stageWidth, stageHeight, setStageSize, cropRatio, setCropRatio, cropRect, setCropRect, selectedId, images, updateImage, setTool, saveHistory } = useEditorStore();
    
    if (tool === 'crop') {
        const handleConfirmCrop = async () => {
          if (!cropRect || !selectedId) return;
          const imgObj = images.find(i => i.id === selectedId);
          if (imgObj && imgObj.url) {
             try {
               const newUrl = await applyDestructiveCrop(imgObj.url, cropRect.x - imgObj.x, cropRect.y - imgObj.y, cropRect.width, cropRect.height, imgObj.width, imgObj.height);
               saveHistory();
               updateImage(selectedId, {
                 url: newUrl,
                 width: cropRect.width,
                 height: cropRect.height,
                 x: cropRect.x,
                 y: cropRect.y
               });
               setTool('select');
             } catch(err) { console.error('Crop failed', err); }
          }
        };

        const handleRatioChange = (id: number | 'free') => {
           setCropRatio(id);
           if (id !== 'free' && cropRect) {
               const numRatio = Number(id);
               const { x, y, width, height } = cropRect;
               let newWidth = width;
               let newHeight = height;
       
               if (width / height > numRatio) {
                   newWidth = height * numRatio;
               } else {
                   newHeight = width / numRatio;
               }
       
               setCropRect({
                   x: x + (width - newWidth) / 2,
                   y: y + (height - newHeight) / 2,
                   width: newWidth,
                   height: newHeight
               });
           }
        };

        return (
            <div className="mb-2"><Accordion title="Crop Image" defaultExpanded={true}>
               
               <div className="space-y-2">
                 <label className="text-[10px] text-zinc-400 font-medium tracking-wide">Aspect Ratio</label>
                 <div className="grid grid-cols-2 gap-2">
                   {[ 
                     { id: 'free', label: 'Free' },
                     { id: 1, label: '1:1 Square' },
                     { id: 1.777, label: '16:9' },
                     { id: 1.333, label: '4:3' }
                   ].map(ratio => (
                     <button 
                       key={ratio.id} 
                       onClick={() => handleRatioChange(ratio.id as any)}
                       className={`px-2 py-1.5 rounded text-xs font-bold transition-colors ${cropRatio === ratio.id ? 'bg-indigo-600 text-white' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'}`}
                     >
                       {ratio.label}
                     </button>
                   ))}
                 </div>
               </div>

               <div className="flex gap-2 pt-2">
                 <button onClick={handleConfirmCrop} className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold py-2 rounded shrink-0">
                   Confirm Crop
                 </button>
                 <button onClick={() => setTool('select')} className="flex-1 bg-zinc-700 hover:bg-zinc-600 text-white text-xs font-bold py-2 rounded shrink-0">
                   Cancel
                 </button>
               </div>
            </Accordion></div>
        )
    }

    if (tool === 'select') {
        return (
            <div className="mb-2"><Accordion title="Canvas" defaultExpanded={true}>
               <div className="space-y-1.5 flex flex-col">
                  <label className="text-[10px] text-zinc-400 font-medium tracking-wide">Background Color</label>
                  <div className="flex items-center gap-2 bg-zinc-800/50 border border-zinc-800 rounded p-1">
                    <input type="color" value={canvasBgColor} onChange={(e) => setCanvasBgColor(e.target.value)} className="w-6 h-6 rounded border-none bg-transparent cursor-pointer p-0" />
                    <span className="text-[11px] font-mono font-bold uppercase">{canvasBgColor}</span>
                  </div>
               </div>
               <div className="grid grid-cols-2 gap-3">
                 <div className="space-y-1 flex flex-col">
                   <label className="text-[10px] text-zinc-400 font-medium tracking-wide">Width</label>
                   <input type="number" value={stageWidth} onChange={e => setStageSize(Number(e.target.value), stageHeight)} className="w-full bg-zinc-900 border border-zinc-800 rounded-sm px-2 py-1.5 text-xs outline-none focus:border-indigo-500 font-mono text-white" />
                 </div>
                 <div className="space-y-1 flex flex-col">
                   <label className="text-[10px] text-zinc-400 font-medium tracking-wide">Height</label>
                   <input type="number" value={stageHeight} onChange={e => setStageSize(stageWidth, Number(e.target.value))} className="w-full bg-zinc-900 border border-zinc-800 rounded-sm px-2 py-1.5 text-xs outline-none focus:border-indigo-500 font-mono text-white" />
                 </div>
               </div>
            </Accordion></div>
        )
    }

    return (
       <div className="mb-2"><Accordion title={<div className="flex items-center gap-2"><Settings2 className="w-4 h-4" /> {tool} Options</div>} defaultExpanded={true}>
          
          {['eraser', 'pen', 'rect', 'circle', 'text'].includes(tool) && (
              <PropertySlider label="Brush / Border Size" value={toolOptions.size} min={1} max={100} onChange={v => setToolOptions({ size: v })} />
          )}

          {['magic-wand'].includes(tool) && (
              <PropertySlider label="Color Tolerance" value={toolOptions.tolerance} min={0} max={255} onChange={v => setToolOptions({ tolerance: v })} />
          )}

          {['pen', 'rect', 'circle', 'text'].includes(tool) && (
             <div className="space-y-1.5 flex flex-col mt-4">
                <label className="text-[10px] text-zinc-400 font-medium tracking-wide">Active Color</label>
                <div className="flex items-center gap-2 bg-zinc-800/50 border border-zinc-800 rounded p-1">
                  <input type="color" value={toolOptions.color} onChange={(e) => setToolOptions({ color: e.target.value })} className="w-6 h-6 rounded border-none bg-transparent cursor-pointer p-0" />
                  <span className="text-[11px] font-mono font-bold uppercase">{toolOptions.color}</span>
                  </div>
               </div>
            )}
       </Accordion></div>
    );
};

const LayerList = () => {
  const { images, selectedId, selectImage, reorderLayer, updateImage, removeImage, addImage } = useEditorStore();
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedId(id);
    e.dataTransfer.effectAllowed = 'move';
    
    e.dataTransfer.setData('text/plain', id);
  };

  const handleDragOver = (e: React.DragEvent, id: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!draggedId || draggedId === targetId) return;
    
    
    const targetIndex = images.findIndex(img => img.id === targetId);
    if (targetIndex !== -1) {
      reorderLayer(draggedId, targetIndex);
    }
    setDraggedId(null);
  };

  const handleMergeDown = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const idx = images.findIndex(img => img.id === id);
    if (idx <= 0) return;
    
    const maxIdx = Math.max(idx, idx - 1);
    const minIdx = Math.min(idx, idx - 1);
    const topNode = images[maxIdx];
    const bottomNode = images[minIdx];

    
    const stage = Konva.stages[0];
    if (!stage) return;

    
    const oldVisibilities = images.map(img => ({ id: img.id, visible: img.visible }));
    const layer = stage.getLayers()[0];
    
    images.forEach(img => {
      if (img.id !== topNode.id && img.id !== bottomNode.id) {
         updateImage(img.id, { visible: false });
      } else {
         updateImage(img.id, { visible: true }); 
      }
    });

    
    setTimeout(() => {
       
       const node1 = stage.findOne(`#image-${topNode.id}`);
       const node2 = stage.findOne(`#image-${bottomNode.id}`);
       let minX = 0, minY = 0, maxX = stage.width(), maxY = stage.height();

       if (node1 && node2) {
          const rect1 = (node1 as any).getClientRect({ skipTransform: false });
          const rect2 = (node2 as any).getClientRect({ skipTransform: false });
          minX = Math.min(rect1.x, rect2.x);
          minY = Math.min(rect1.y, rect2.y);
          maxX = Math.max(rect1.x + rect1.width, rect2.x + rect2.width);
          maxY = Math.max(rect1.y + rect1.height, rect2.y + rect2.height);
       }
       
       const width = maxX - minX;
       const height = maxY - minY;

       const dataURL = stage.toDataURL({
         x: minX,
         y: minY,
         width,
         height,
         pixelRatio: 2
       });

       
       oldVisibilities.forEach(v => {
         updateImage(v.id, { visible: v.visible });
       });

       
       removeImage(topNode.id);
       removeImage(bottomNode.id);

       addImage({
         id: `merged-${Date.now()}`,
         url: dataURL,
         originalUrl: dataURL,
         x: minX,
         y: minY,
         width: width,
         height: height,
         rotation: 0,
         filters: { ...defaultFilters },
         opacity: 1,
         visible: true,
       });

    }, 50);
  };

  
  const reversedImages = [...images].reverse();

  return (
    <div className="mb-2"><Accordion title={<div className="flex items-center gap-2"><Layers className="w-3.5 h-3.5" /> Layers</div>} defaultExpanded={true}><div className="bg-zinc-900/50 border border-zinc-800/80 rounded-md flex flex-col max-h-48 overflow-y-auto shadow-sm">
        {reversedImages.map((img, i) => (
          <div 
            key={img.id}
            draggable
            onDragStart={(e) => handleDragStart(e, img.id)}
            onDragOver={(e) => handleDragOver(e, img.id)}
            onDrop={(e) => handleDrop(e, img.id)}
            onClick={() => selectImage(img.id)}
            className={`group flex items-center justify-between p-2 cursor-pointer border-b border-zinc-800/50 last:border-0 hover:bg-zinc-800/80 transition-colors ${selectedId === img.id ? 'bg-indigo-500/10' : ''}`}
          >
            <div className="flex items-center gap-2 overflow-hidden">
               <GripVertical className="w-3.5 h-3.5 text-zinc-600 cursor-grab active:cursor-grabbing" />
               <div className="w-7 h-7 bg-zinc-950 rounded-sm border border-zinc-800 flex items-center justify-center overflow-hidden shrink-0 shadow-sm">
                  {img.isText ? (
                    <span className="text-[10px] font-bold text-zinc-400" style={{ color: img.color }}>T</span>
                  ) : (
                    <img src={img.url} className="w-full h-full object-cover" alt="Layer thumbnail" />
                  )}
               </div>
               <span className={`text-[11px] font-medium tracking-wide truncate w-24 ${selectedId === img.id ? 'text-indigo-300' : 'text-zinc-300'}`}>
                 {img.isText ? `Text: ${img.text}` : `Layer ${images.length - i}`}
               </span>
            </div>
            
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
               {images.findIndex(i => i.id === img.id) > 0 && (
                 <button 
                   onClick={(e) => handleMergeDown(img.id, e)}
                   title="Merge Down" 
                   className="p-1 hover:bg-zinc-700/80 rounded-sm text-zinc-400 hover:text-zinc-200 transition-colors"
                 >
                   <Merge className="w-3.5 h-3.5" />
                 </button>
               )}
               <button 
                 onClick={(e) => { e.stopPropagation(); updateImage(img.id, { visible: img.visible === false ? true : false }); }}
                 className="p-1 hover:bg-zinc-700/80 rounded-sm text-zinc-400 hover:text-zinc-200 transition-colors"
               >
                 {img.visible === false ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
               </button>
            </div>
          </div>
        ))}
        {images.length === 0 && (
          <div className="p-4 text-center text-[10px] font-medium tracking-widest text-zinc-500">No Layers</div>
        )}
      </div></Accordion></div>
  );
};

export const PropertiesPanel = () => {
  const { tool, selectedId, images, updateImage, bringToFront, sendToBack, bringForward, sendBackward, alignLayer } = useEditorStore();
  
  const selectedImage = images.find(img => img.id === selectedId);

  if (!selectedImage && tool === 'select') {
    return (
      <div className="w-80 bg-zinc-950/80 backdrop-blur-md border-l border-zinc-800/80 p-5 h-full overflow-y-auto text-zinc-100 flex flex-col gap-0 z-10 shadow-sm shrink-0">
         <ToolPanel />
         <LayerList />
         <div className="flex flex-col justify-center items-center text-zinc-500 h-40 border border-zinc-800/60 rounded bg-zinc-800/20">
            <p className="text-[11px] uppercase tracking-wider font-bold text-center">Select an element</p>
         </div>
      </div>
    );
  }
  
  if (!selectedImage && tool !== 'select') {
     return (
      <div className="w-80 bg-zinc-950/80 backdrop-blur-md border-l border-zinc-800/80 p-5 h-full overflow-y-auto text-zinc-100 flex flex-col gap-0 z-10 shadow-sm shrink-0">
         <ToolPanel />
         <LayerList />
      </div>
     );
  }

  const handleFilterChange = (key: keyof typeof selectedImage.filters, value: any) => {
    useEditorStore.getState().saveHistory();
    updateImage(selectedImage.id, {
      filters: { ...selectedImage.filters, [key]: value }
    });
  };

  const handleMetadataChange = (key: string, value: string) => {
    
    updateImage(selectedImage.id, {
      metadata: { ...selectedImage.metadata, [key]: value }
    });
  };

  const handleAddMetadataField = () => {
    const key = prompt('Enter new metadata field name:');
    if (key && !selectedImage.metadata?.[key]) {
      updateImage(selectedImage.id, {
        metadata: { ...selectedImage.metadata, [key]: '' }
      });
    }
  };

  return (
    <div className="w-80 bg-zinc-950/80 backdrop-blur-md border-l border-zinc-800/80 p-5 h-full overflow-y-auto text-zinc-100 flex flex-col gap-0 z-10 shadow-sm shrink-0">
      <ToolPanel />
      <LayerList />
      
      <div className="mb-2"><Accordion title="Transform & Layer" defaultExpanded={true}><div className="space-y-4">
           <PropertySlider label="Rotation" value={selectedImage.rotation || 0} min={-180} max={180} onChange={(v) => updateImage(selectedImage.id, { rotation: v })} />
           <PropertySlider label="Opacity" value={selectedImage.opacity ?? 1} min={0} max={1} step={0.05} onChange={(v) => updateImage(selectedImage.id, { opacity: v })} />
           
           <div className="flex items-center gap-3">
             <label className="flex-1 flex justify-center p-2 bg-zinc-900/50 hover:bg-zinc-800 rounded border border-zinc-800 cursor-pointer transition">
                <FlipHorizontal className="w-4 h-4 text-zinc-400" />
                <input type="checkbox" checked={selectedImage.flipX} onChange={(e) => updateImage(selectedImage.id, { flipX: e.target.checked })} className="hidden" />
             </label>
             <label className="flex-1 flex justify-center p-2 bg-zinc-900/50 hover:bg-zinc-800 rounded border border-zinc-800 cursor-pointer transition">
                <FlipVertical className="w-4 h-4 text-zinc-400" />
                <input type="checkbox" checked={selectedImage.flipY} onChange={(e) => updateImage(selectedImage.id, { flipY: e.target.checked })} className="hidden" />
             </label>
           </div>
           
           <div className="grid grid-cols-2 gap-1.5 mt-2">
              <button onClick={() => bringForward(selectedImage.id)} className="bg-zinc-800/50 hover:bg-zinc-700 py-1.5 rounded text-[9px] uppercase font-bold tracking-wider text-zinc-300 border border-zinc-800 transition">Bring Forward</button>
              <button onClick={() => sendBackward(selectedImage.id)} className="bg-zinc-800/50 hover:bg-zinc-700 py-1.5 rounded text-[9px] uppercase font-bold tracking-wider text-zinc-300 border border-zinc-800 transition">Send Backward</button>
              <button onClick={() => bringToFront(selectedImage.id)} className="bg-zinc-800/50 hover:bg-zinc-700 py-1.5 rounded text-[9px] uppercase font-bold tracking-wider text-zinc-300 border border-zinc-800 transition">Bring to Front</button>
              <button onClick={() => sendToBack(selectedImage.id)} className="bg-zinc-800/50 hover:bg-zinc-700 py-1.5 rounded text-[9px] uppercase font-bold tracking-wider text-zinc-300 border border-zinc-800 transition">Send to Back</button>
           </div>
           
           <div className="grid grid-cols-3 gap-1.5 mt-2">
              <button onClick={() => alignLayer(selectedImage.id, 'left')} className="p-1.5 bg-zinc-900 hover:bg-zinc-800 rounded-sm flex justify-center"><AlignLeft className="w-3.5 h-3.5" /></button>
              <button onClick={() => alignLayer(selectedImage.id, 'center')} className="p-1.5 bg-zinc-900 hover:bg-zinc-800 rounded-sm flex justify-center"><AlignHorizontalSpaceAround className="w-3.5 h-3.5" /></button>
              <button onClick={() => alignLayer(selectedImage.id, 'right')} className="p-1.5 bg-zinc-900 hover:bg-zinc-800 rounded-sm flex justify-center"><AlignRight className="w-3.5 h-3.5" /></button>
           </div>

           {!selectedImage.isText && selectedImage.type !== 'text' && (
             <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-zinc-800/50">
               <div className="space-y-1 flex flex-col">
                 <label className="text-[10px] text-zinc-400 font-medium tracking-wide">Width</label>
                 <input 
                   type="number"
                   value={Math.round(selectedImage.width || 0)}
                   onChange={(e) => updateImage(selectedImage.id, { width: Number(e.target.value) })}
                   className="w-full bg-zinc-900 border border-zinc-800 rounded-sm px-2 py-1.5 text-xs outline-none focus:border-indigo-500 font-mono text-white"
                 />
               </div>
               <div className="space-y-1 flex flex-col">
                 <label className="text-[10px] text-zinc-400 font-medium tracking-wide">Height</label>
                 <input 
                   type="number"
                   value={Math.round(selectedImage.height || 0)}
                   onChange={(e) => updateImage(selectedImage.id, { height: Number(e.target.value) })}
                   className="w-full bg-zinc-900 border border-zinc-800 rounded-sm px-2 py-1.5 text-xs outline-none focus:border-indigo-500 font-mono text-white"
                 />
               </div>
             </div>
           )}
        </div></Accordion></div><div className="mb-2"><Accordion title="Shadow"><div className="space-y-4 mb-2">
            <div className="space-y-1.5 flex flex-col">
               <label className="text-[10px] text-zinc-400 font-medium tracking-wide">Color</label>
               <div className="flex items-center gap-2 bg-zinc-800/50 border border-zinc-800 rounded p-1 w-fit">
                 <input 
                   type="color" 
                   value={selectedImage.shadowColor || '#000000'} 
                   onChange={(e) => updateImage(selectedImage.id, { shadowColor: e.target.value })}
                   className="w-6 h-6 rounded border-none bg-transparent cursor-pointer p-0"
                 />
               </div>
            </div>
            <PropertySlider label="Opacity" value={selectedImage.shadowOpacity ?? 0} min={0} max={1} step={0.05} onChange={(v) => updateImage(selectedImage.id, { shadowOpacity: v })} />
            <PropertySlider label="Blur" value={selectedImage.shadowBlur || 0} min={0} max={100} onChange={(v) => updateImage(selectedImage.id, { shadowBlur: v })} />
            
            <div className="grid grid-cols-2 gap-3 mt-4">
              <div className="space-y-1">
                <label className="text-[10px] text-zinc-400 font-medium tracking-wide">Offset X</label>
                <input type="range" value={selectedImage.shadowOffsetX || 0} min={-100} max={100} onChange={(e) => updateImage(selectedImage.id, { shadowOffsetX: Number(e.target.value) })} className="w-full accent-indigo-500" />
                <div className="text-[9px] text-zinc-500 text-right mt-1 font-mono">{selectedImage.shadowOffsetX || 0}</div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-zinc-400 font-medium tracking-wide">Offset Y</label>
                <input type="range" value={selectedImage.shadowOffsetY || 0} min={-100} max={100} onChange={(e) => updateImage(selectedImage.id, { shadowOffsetY: Number(e.target.value) })} className="w-full accent-indigo-500" />
                <div className="text-[9px] text-zinc-500 text-right mt-1 font-mono">{selectedImage.shadowOffsetY || 0}</div>
              </div>
            </div>
        </div></Accordion>
        
        <div className="mb-2"><Accordion title="Properties">
        {selectedImage.isText || selectedImage.type === 'text' ? (
          <div className="space-y-5">
             <div className="space-y-1.5">
              <label className="text-[10px] text-zinc-400 font-medium tracking-wide">Text</label>
              <input 
                type="text" 
                value={selectedImage.text || ''} 
                onChange={(e) => updateImage(selectedImage.id, { text: e.target.value })}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-sm px-2 py-1.5 text-xs outline-none focus:border-indigo-500"
              />
            </div>
            <PropertySlider label="Font Size" value={selectedImage.fontSize || 32} min={10} max={200} onChange={(v) => updateImage(selectedImage.id, { fontSize: v })} />
            <div className="space-y-1.5 flex flex-col">
              <label className="text-[10px] text-zinc-400 font-medium tracking-wide">Font Family</label>
              <select 
                value={selectedImage.fontFamily || 'sans-serif'} 
                onChange={(e) => updateImage(selectedImage.id, { fontFamily: e.target.value })}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-sm px-2 py-1.5 text-xs outline-none focus:border-indigo-500 text-white"
              >
                <option value="sans-serif">Sans-Serif</option>
                <option value="serif">Serif</option>
                <option value="monospace">Monospace</option>
                <option value="Impact">Impact</option>
                <option value="Arial Black">Arial Black</option>
              </select>
            </div>
            <div className="space-y-1.5 flex flex-col">
              <label className="text-[10px] text-zinc-400 font-medium tracking-wide">Align</label>
              <select 
                value={selectedImage.textAlign || 'left'} 
                onChange={(e) => updateImage(selectedImage.id, { textAlign: e.target.value })}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-sm px-2 py-1.5 text-xs outline-none focus:border-indigo-500 text-white"
              >
                <option value="left">Left</option>
                <option value="center">Center</option>
                <option value="right">Right</option>
              </select>
            </div>
            <div className="space-y-1.5 flex flex-col">
              <label className="text-[10px] text-zinc-400 font-medium tracking-wide">Style</label>
              <select 
                value={selectedImage.fontStyle || 'normal'} 
                onChange={(e) => updateImage(selectedImage.id, { fontStyle: e.target.value })}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-sm px-2 py-1.5 text-xs outline-none focus:border-indigo-500 text-white"
              >
                <option value="normal">Normal</option>
                <option value="bold">Bold</option>
                <option value="italic">Italic</option>
                <option value="italic bold">Bold Italic</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-4">
               <div className="space-y-1.5 flex flex-col">
                 <label className="text-[10px] text-zinc-400 font-medium tracking-wide">Color</label>
                 <div className="flex items-center gap-2 bg-zinc-800/50 border border-zinc-800 rounded p-1">
                   <input 
                     type="color" 
                     value={selectedImage.color || '#ffffff'} 
                     onChange={(e) => updateImage(selectedImage.id, { color: e.target.value })}
                     className="w-6 h-6 rounded border-none bg-transparent cursor-pointer p-0"
                   />
                 </div>
               </div>
               <div className="space-y-1.5 flex flex-col">
                 <label className="text-[10px] text-zinc-400 font-medium tracking-wide">Stroke</label>
                 <div className="flex items-center gap-2 bg-zinc-800/50 border border-zinc-800 rounded p-1">
                   <input 
                     type="color" 
                     value={selectedImage.stroke || '#000000'} 
                     onChange={(e) => updateImage(selectedImage.id, { stroke: e.target.value })}
                     className="w-6 h-6 rounded border-none bg-transparent cursor-pointer p-0"
                   />
                 </div>
               </div>
            </div>
            <PropertySlider label="Stroke Size" value={selectedImage.strokeWidth || 0} min={0} max={20} onChange={(v) => updateImage(selectedImage.id, { strokeWidth: v })} />
          </div>
        ) : (
          <div className="space-y-5">
             <div className="text-[9px] uppercase tracking-wider font-bold text-zinc-500 break-all bg-zinc-800/30 border border-zinc-800 p-2 rounded">
                 <span className="text-zinc-600 block mb-0.5">Format</span>
                 <span className="text-indigo-400">{selectedImage.originalUrl?.split(';')[0]?.replace('data:', '') || 'N/A'}</span>
             </div>
             
             <PropertySlider label="Brightness" value={selectedImage.filters.brightness} min={-100} max={100} onChange={v => handleFilterChange('brightness', v)} />
             <PropertySlider label="Contrast" value={selectedImage.filters.contrast} min={-100} max={100} onChange={v => handleFilterChange('contrast', v)} />
             <PropertySlider label="Saturation" value={selectedImage.filters.saturation || 0} min={-100} max={100} onChange={v => handleFilterChange('saturation', v)} />
             <PropertySlider label="Hue" value={selectedImage.filters.hue || 0} min={-100} max={100} onChange={v => handleFilterChange('hue', v)} />
             <PropertySlider label="Blur" value={selectedImage.filters.blurRadius} min={0} max={40} onChange={v => handleFilterChange('blurRadius', v)} />
             
             <div className="h-px bg-zinc-800 my-5" />
             <h4 className="text-[11px] font-semibold text-zinc-300 tracking-wide flex items-center justify-between mb-3">Vignette</h4>
             <PropertySlider label="Vig. Intensity" value={selectedImage.filters.vignetteIntensity || 0} min={0} max={1} step={0.05} onChange={v => handleFilterChange('vignetteIntensity', v)} />
             <PropertySlider label="Vig. Feather" value={selectedImage.filters.vignetteFeather ?? 0.5} min={0} max={1} step={0.05} onChange={v => handleFilterChange('vignetteFeather', v)} />
             
             <div className="h-px bg-zinc-800 my-5" />
             <h4 className="text-[11px] font-semibold text-zinc-300 tracking-wide flex items-center justify-between mb-3">Effects</h4>
             
             <div className="grid grid-cols-2 gap-2">
                 <label className="flex items-center justify-between p-2 bg-zinc-800/30 rounded border border-zinc-800 cursor-pointer">
                    <span className="text-[10px] uppercase font-bold tracking-wider">Grayscale</span>
                    <input type="checkbox" checked={selectedImage.filters.grayscale} onChange={(e) => handleFilterChange('grayscale', e.target.checked)} className="accent-indigo-500 w-3 h-3" />
                 </label>
                 <label className="flex items-center justify-between p-2 bg-zinc-800/30 rounded border border-zinc-800 cursor-pointer">
                    <span className="text-[10px] uppercase font-bold tracking-wider">Sepia</span>
                    <input type="checkbox" checked={selectedImage.filters.sepia} onChange={(e) => handleFilterChange('sepia', e.target.checked)} className="accent-indigo-500 w-3 h-3" />
                 </label>
                 <label className="flex items-center justify-between p-2 bg-zinc-800/30 rounded border border-zinc-800 cursor-pointer col-span-2">
                    <span className="text-[10px] uppercase font-bold tracking-wider">Invert</span>
                    <input type="checkbox" checked={selectedImage.filters.invert} onChange={(e) => handleFilterChange('invert', e.target.checked)} className="accent-indigo-500 w-3 h-3" />
                 </label>
             </div>

             {selectedImage.metadata && (
               <>
                 <div className="h-px bg-zinc-800 my-5" />
                 <div className="flex items-center justify-between mb-3">
                   <h4 className="text-[11px] font-semibold text-zinc-300 tracking-wide flex items-center justify-between">Metadata</h4>
                   <button onClick={handleAddMetadataField} className="text-[9px] uppercase font-bold text-indigo-400 hover:text-indigo-300 transition px-1.5 py-0.5 border border-indigo-500/30 rounded bg-indigo-500/10">Add Field</button>
                 </div>
                 <div className="bg-zinc-800/30 border border-zinc-800 p-2 rounded max-h-40 overflow-y-auto space-y-1 overscroll-contain">
                   {Object.keys(selectedImage.metadata).length === 0 && (
                     <div className="text-[10px] text-zinc-500 italic text-center py-2">No metadata found</div>
                   )}
                   {Object.entries(selectedImage.metadata).map(([k, v]) => {
                     if (typeof v === 'object') return null;
                     return (
                       <div key={k} className="flex flex-col gap-1 border-b border-zinc-800/50 pb-2 mb-1 last:border-0 last:pb-0 last:mb-0">
                         <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider truncate" title={k}>{k}</span>
                         <input 
                           type="text"
                           value={String(v)} 
                           onChange={(e) => handleMetadataChange(k, e.target.value)}
                           className="text-[10px] bg-zinc-800/50 border border-zinc-800 rounded px-1.5 py-1 text-zinc-300 font-mono w-full outline-none focus:border-indigo-500 transition-colors"
                         />
                       </div>
                     );
                   })}
                 </div>
               </>
             )}
          </div>
        )}
        </Accordion></div>
      </div>
    </div>
  );
};
