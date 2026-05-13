import React, { useState, useEffect, useRef } from 'react';
import { Group, Rect, Path } from 'react-konva';

interface CropOverlayProps {
  imageNode: any;
  stageScale: number;
  stageWidth: number;
  stageHeight: number;
  cropRatio?: number | 'free';
  onCropChange: (rect: {x: number, y: number, width: number, height: number}) => void;
  cropRect: {x: number, y: number, width: number, height: number} | null;
}

export const CropOverlay = ({ imageNode, stageScale, stageWidth, stageHeight, cropRatio = 'free', onCropChange, cropRect }: CropOverlayProps) => {

  const [activeHandle, setActiveHandle] = useState<string | null>(null);

  useEffect(() => {
    if (imageNode && !cropRect) {
      onCropChange({
        x: imageNode.x,
        y: imageNode.y,
        width: imageNode.width,
        height: imageNode.height
      });
    }
  }, [imageNode?.id]);

  if (!cropRect) return null;

  const handleSize = 12 / stageScale;

  const getHandles = () => {
    const { x, y, width, height } = cropRect;
    return [
      { id: 'nw', x, y },
      { id: 'n', x: x + width / 2, y },
      { id: 'ne', x: x + width, y },
      { id: 'w', x, y: y + height / 2 },
      { id: 'e', x: x + width, y: y + height / 2 },
      { id: 'sw', x, y: y + height },
      { id: 's', x: x + width / 2, y: y + height },
      { id: 'se', x: x + width, y: y + height }
    ];
  };

  const getCursor = (handleId: string) => {
    const cursorMap: Record<string, string> = { nw: 'nwse-resize', n: 'ns-resize', ne: 'nesw-resize', w: 'ew-resize', e: 'ew-resize', sw: 'nesw-resize', s: 'ns-resize', se: 'nwse-resize', move: 'move' };
    return cursorMap[handleId];
  };

  const onDragMove = (e: any, handleId: string) => {
    e.cancelBubble = true;
    const stage = e.target.getStage();
    const cursor = getCursor(handleId);
    if (stage) stage.container().style.cursor = cursor;

    const pos = e.target.position();
    let newX = cropRect.x;
    let newY = cropRect.y;
    let newW = cropRect.width;
    let newH = cropRect.height;
    
    if (handleId === 'move') {
      const diffX = pos.x - cropRect.x - cropRect.width/2;
      const diffY = pos.y - cropRect.y - cropRect.height/2;
      onCropChange({ x: newX + diffX, y: newY + diffY, width: newW, height: newH });
      return;
    }

    
    if (handleId.includes('e')) newW = pos.x - newX;
    if (handleId.includes('w')) {
      newW = (cropRect.x + cropRect.width) - pos.x;
      newX = pos.x;
    }
    if (handleId.includes('s')) newH = pos.y - newY;
    if (handleId.includes('n')) {
      newH = (cropRect.y + cropRect.height) - pos.y;
      newY = pos.y;
    }

    if (cropRatio !== 'free') {
       const ratio = cropRatio as number;
       if (handleId.includes('e') || handleId.includes('w')) {
          newH = Math.abs(newW) / ratio;
          if (handleId.includes('n')) newY = (cropRect.y + cropRect.height) - newH;
       } 
       else if (handleId.includes('n') || handleId.includes('s')) {
          newW = Math.abs(newH) * ratio;
          if (handleId.includes('w')) newX = (cropRect.x + cropRect.width) - newW;
       }
    }

    if (newW < 10 / stageScale) {
       newW = 10 / stageScale;
       if (handleId.includes('w')) newX = (cropRect.x + cropRect.width) - newW;
       if (cropRatio !== 'free' && (handleId.includes('e') || handleId.includes('w'))) {
          newH = newW / (cropRatio as number);
          if (handleId.includes('n')) newY = (cropRect.y + cropRect.height) - newH;
       }
    }
    if (newH < 10 / stageScale) {
       newH = 10 / stageScale;
       if (handleId.includes('n')) newY = (cropRect.y + cropRect.height) - newH;
       if (cropRatio !== 'free' && (handleId.includes('n') || handleId.includes('s'))) {
          newW = newH * (cropRatio as number);
          if (handleId.includes('w')) newX = (cropRect.x + cropRect.width) - newW;
       }
    }

    onCropChange({ x: newX, y: newY, width: newW, height: newH });
  };

  const onDragEnd = (e: any) => {
    const stage = e.target.getStage();
    if (stage) stage.container().style.cursor = 'default';
    
    
    e.target.position({
       x: e.target.attrs.originalX,
       y: e.target.attrs.originalY
    });
  };

  
  const bgPath = `M -1000 -1000 L 9999 -1000 L 9999 9999 L -1000 9999 Z M ${cropRect.x} ${cropRect.y} L ${cropRect.x + cropRect.width} ${cropRect.y} L ${cropRect.x + cropRect.width} ${cropRect.y + cropRect.height} L ${cropRect.x} ${cropRect.y + cropRect.height} Z`;

  return (
    <Group>
      {/* Dark overlay with hole */}
      <Path
        data={bgPath}
        fill="rgba(0,0,0,0.6)"
        fillRule="evenodd"
        listening={false}
      />
      
      {/* Main crop rect for moving */}
      <Rect
        x={cropRect.x}
        y={cropRect.y}
        width={cropRect.width}
        height={cropRect.height}
        stroke="#ffffff"
        strokeWidth={2 / stageScale}
        draggable
        onDragMove={(e) => {
           e.cancelBubble = true;
           const newX = e.target.x();
           const newY = e.target.y();
           onCropChange({ ...cropRect, x: newX, y: newY });
        }}
        onMouseEnter={(e) => {
          const stage = e.target.getStage();
          if (stage) stage.container().style.cursor = 'move';
        }}
        onMouseLeave={(e) => {
          const stage = e.target.getStage();
          if (stage && !e.target.isDragging()) stage.container().style.cursor = 'default';
        }}
      />

      {/* Resize handles */}
      {getHandles().map(h => (
        <Rect
          key={h.id}
          x={h.x - handleSize/2}
          y={h.y - handleSize/2}
          width={handleSize}
          height={handleSize}
          fill="#ffffff"
          draggable
          originalX={h.x - handleSize/2}
          originalY={h.y - handleSize/2}
          dragBoundFunc={(pos) => pos}
          onDragMove={(e) => onDragMove(e, h.id)}
          onDragEnd={onDragEnd}
          onMouseEnter={(e) => {
            const stage = e.target.getStage();
            if (stage) stage.container().style.cursor = getCursor(h.id);
          }}
          onMouseLeave={(e) => {
             const stage = e.target.getStage();
             if (stage && !e.target.isDragging()) stage.container().style.cursor = 'default';
          }}
        />
      ))}
    </Group>
  );
};
