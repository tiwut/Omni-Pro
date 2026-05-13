import React, { useEffect, useRef } from 'react';
import { Sidebar } from './components/Sidebar';
import { EditorCanvas } from './components/EditorCanvas';
import { PropertiesPanel } from './components/PropertiesPanel';
import { Topbar } from './components/Topbar';
import { useEditorStore } from './store/useEditorStore';

export default function App() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { setStageSize } = useEditorStore();

  useEffect(() => {
    
    const updateSize = () => {
      if (containerRef.current) {
        setStageSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
      }
    };
    
    window.addEventListener('resize', updateSize);
    updateSize(); 
    
    return () => window.removeEventListener('resize', updateSize);
  }, [setStageSize]);

  return (
    <div className="flex flex-col w-full h-screen bg-zinc-950 text-zinc-300 overflow-hidden font-sans selection:bg-indigo-500/30 select-none">
      <Topbar />
      <div className="flex flex-1 overflow-hidden relative">
        <Sidebar />
        
        {}
        <div 
          ref={containerRef} 
          className="flex-1 relative overflow-hidden outline-none flex items-center justify-center p-8 bg-[radial-gradient(#27272a_1px,transparent_1px)] [background-size:16px_16px]"
          style={{ backgroundColor: '#09090b' }}
        >
          <EditorCanvas />
        </div>
        
        <PropertiesPanel />
      </div>
    </div>
  );
}
