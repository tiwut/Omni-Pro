import React, { useEffect, useRef, useState } from 'react';
import { Stage, Layer, Image as KonvaImage, Transformer, Text, Rect, Circle, Line } from 'react-konva';
import useImage from 'use-image';
import Konva from 'konva';
import { useEditorStore, ImageNode, defaultFilters } from '../store/useEditorStore';

if (!(Konva.Filters as any).Vignette) {
  (Konva.Filters as any).Vignette = function (imageData: any) {
    const data = imageData.data;
    const w = imageData.width;
    const h = imageData.height;
    const intensity = (this as any).getAttr('vignetteIntensity') || 0;
    
    if (intensity === 0) return;

    const cx = w / 2;
    const cy = h / 2;
    const maxDist = Math.sqrt(cx * cx + cy * cy);
    const feather = (this as any).getAttr('vignetteFeather') ?? 0.5;
    const startRadius = maxDist * (1 - feather);
    const diff = maxDist - startRadius;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > startRadius) {
          let f = diff > 0 ? (dist - startRadius) / diff : 1;
          if (f > 1) f = 1;
          f = f * f * (3 - 2 * f);
          const factor = 1 - (f * intensity);
          
          const idx = (y * w + x) * 4;
          data[idx] = data[idx] * factor;
          data[idx + 1] = data[idx + 1] * factor;
          data[idx + 2] = data[idx + 2] * factor;
        }
      }
    }
  };
}

const KonvaImageNode = ({ node, isSelected, isToolActive, onSelect, onChange }: { 
  node: ImageNode; 
  isSelected: boolean; 
  isToolActive: boolean;
  onSelect: () => void; 
  onChange: (attrs: Partial<ImageNode>) => void; 
}) => {
  const [image] = useImage(node.url || '', node.url?.startsWith('blob:') || node.url?.startsWith('data:') ? undefined : 'anonymous');
  const [renderedImage, setRenderedImage] = React.useState(image);
  React.useEffect(() => { if (image) setRenderedImage(image); }, [image]);
  const shapeRef = useRef<any>(null);
  const trRef = useRef<Konva.Transformer>(null);

  useEffect(() => {
    if (isSelected && trRef.current && shapeRef.current && !isToolActive) {
      trRef.current.nodes([shapeRef.current]);
      trRef.current.getLayer()?.batchDraw();
    }
  }, [isSelected, isToolActive, node]);

  const activeFilters = [];
  if (node.filters.blurRadius > 0) activeFilters.push(Konva.Filters.Blur);
  if (node.filters.brightness !== 0) activeFilters.push(Konva.Filters.Brighten);
  if (node.filters.contrast !== 0) activeFilters.push(Konva.Filters.Contrast);
  if (node.filters.sepia) activeFilters.push(Konva.Filters.Sepia);
  if (node.filters.grayscale) activeFilters.push(Konva.Filters.Grayscale);
  if (node.filters.invert) activeFilters.push(Konva.Filters.Invert);
  if (node.filters.posterize < 255) activeFilters.push(Konva.Filters.Posterize);
  if (node.filters.noise > 0) activeFilters.push(Konva.Filters.Noise);
  if (node.filters.pixelate > 1) activeFilters.push(Konva.Filters.Pixelate);
  if (node.filters.saturation !== 0 || node.filters.hue !== 0) activeFilters.push(Konva.Filters.HSL);
  if (node.filters.vignetteIntensity > 0) activeFilters.push((Konva.Filters as any).Vignette);

  
  useEffect(() => {
    if (image && shapeRef.current && (!node.type || node.type === 'image')) {
      shapeRef.current.clearCache();
      if (activeFilters.length > 0 && !isToolActive) {
        
        const timeoutId = setTimeout(() => {
          if (shapeRef.current) shapeRef.current.cache();
        }, 50);
        return () => clearTimeout(timeoutId);
      }
    }
  }, [renderedImage, image, node.type, node.filters, node.width, node.height, node.crop, activeFilters.length, isToolActive]);

  const onDragEnd = (e: any) => {
    onChange({
      x: e.target.x(),
      y: e.target.y(),
    });
  };

  const onTransformEnd = () => {
    const nodeShape = shapeRef.current;
    if (!nodeShape) return;
    const scaleX = nodeShape.scaleX();
    const scaleY = nodeShape.scaleY();

    nodeShape.scaleX(1);
    nodeShape.scaleY(1);

    onChange({
      x: nodeShape.x(),
      y: nodeShape.y(),
      width: Math.max(5, (nodeShape.width() || 0) * scaleX),
      height: Math.max(5, (nodeShape.height() || 0) * scaleY),
      rotation: nodeShape.rotation(),
    });
  };

  const commonProps = {
    id: `node-${node.id}`,
    x: node.x,
    y: node.y,
    width: node.width,
    height: node.height,
    rotation: node.rotation,
    opacity: node.opacity ?? 1,
    visible: node.visible !== false,
    draggable: !isToolActive,
    onClick: onSelect,
    onTap: onSelect,
    onDragEnd: onDragEnd,
    onTransformEnd: onTransformEnd,
    stroke: node.stroke,
    strokeWidth: node.strokeWidth || 0,
    shadowColor: node.shadowColor,
    shadowBlur: node.shadowBlur,
    shadowOffsetX: node.shadowOffsetX,
    shadowOffsetY: node.shadowOffsetY,
    shadowOpacity: node.shadowOpacity,
    globalCompositeOperation: (node.blendMode as GlobalCompositeOperation) || 'source-over',
    scaleX: node.flipX ? -1 : 1,
    scaleY: node.flipY ? -1 : 1,
    offset: {
      x: node.flipX ? node.width : 0,
      y: node.flipY ? node.height : 0,
    }
  };

  const renderShape = () => {
    switch (node.type) {
      case 'text':
      case undefined:
        if (node.isText || node.type === 'text') {
           return (
             <Text
               {...commonProps}
               ref={shapeRef}
               text={node.text || 'Text'}
               fontSize={node.fontSize || 32}
               fontFamily={node.fontFamily || 'sans-serif'}
               fontStyle={node.fontStyle}
               align={node.textAlign}
               fill={node.color || '#ffffff'}
             />
           );
        }
        
        return (
          <KonvaImage
            {...commonProps}
            id={`image-${node.id}`}
            ref={shapeRef}
            image={renderedImage || image}
            crop={node.crop}
            filters={activeFilters}
            blurRadius={node.filters.blurRadius}
            brightness={node.filters.brightness / 100}
            contrast={node.filters.contrast}
            noise={node.filters.noise}
            pixelSize={node.filters.pixelate}
            levels={node.filters.posterize / 255}
             saturation={node.filters.saturation === -100 ? -10 : Math.log2((node.filters.saturation + 100) / 100)}
             hue={node.filters.hue * 1.8}
             vignetteIntensity={node.filters.vignetteIntensity}
             vignetteFeather={node.filters.vignetteFeather}
          />
        );
      case 'image':
        return (
          <KonvaImage
            {...commonProps}
            id={`image-${node.id}`}
            ref={shapeRef}
            image={renderedImage || image}
            crop={node.crop}
            filters={activeFilters}
            blurRadius={node.filters.blurRadius}
            brightness={node.filters.brightness / 100}
            contrast={node.filters.contrast}
            noise={node.filters.noise}
            pixelSize={node.filters.pixelate}
            levels={node.filters.posterize / 255}
             saturation={node.filters.saturation === -100 ? -10 : Math.log2((node.filters.saturation + 100) / 100)}
             hue={node.filters.hue * 1.8}
             vignetteIntensity={node.filters.vignetteIntensity}
             vignetteFeather={node.filters.vignetteFeather}
          />
        );
      case 'shape':
        if (node.shapeType === 'circle') {
          return (
             <Circle
               {...commonProps}
               width={undefined} height={undefined}
               radius={node.width / 2}
               fill={node.color}
               ref={shapeRef}
             />
          );
        }
        return (
           <Rect
             {...commonProps}
             fill={node.color}
             ref={shapeRef}
           />
        );
      case 'drawing':
        return (
           <Line
             {...commonProps}
             ref={shapeRef}
             points={node.points || []}
             stroke={node.color}
             strokeWidth={node.strokeWidth || 5}
             lineCap="round"
             lineJoin="round"
           />
        );
    }
  };

  return (
    <React.Fragment>
      {renderShape()}
      {isSelected && !isToolActive && (
        <Transformer
          ref={trRef}
          boundBoxFunc={(oldBox, newBox) => {
            if (newBox.width < 5 || newBox.height < 5) return oldBox;
            return newBox;
          }}
        />
      )}
    </React.Fragment>
  );
};

import { applyMagicWand, applyEraserStroke, applyDestructiveCrop } from '../lib/bgRemovalUtils';

import { CropOverlay } from './CropOverlay';

export const EditorCanvas = () => {
  const { 
    images, selectedId, stageWidth, stageHeight, stageScale, 
    selectImage, updateImage, addImage, tool, toolOptions, canvasBgColor, showGrid,
    cropRect, setCropRect, cropRatio
  } = useEditorStore();
  
  const [drawRect, setDrawRect] = useState<{ startX: number, startY: number, w: number, h: number } | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawPath, setDrawPath] = useState<number[]>([]);
  const isToolActive = tool !== 'select';
  
  useEffect(() => {
    if (tool !== 'crop') {
      setCropRect(null);
    }
  }, [tool]);

  const getRelativePointerPosition = (node: any) => {
      const transform = node.getAbsoluteTransform().copy();
      transform.invert();
      const pos = node.getStage().getPointerPosition();
      if (!pos) return { x: 0, y: 0 };
      return transform.point(pos);
  };

  const onMouseDown = async (e: any) => {
    const stage = e.target.getStage();
    const pos = stage.getPointerPosition();
    
    if (tool === 'select') {
      const clickedOnEmpty = e.target === stage || e.target.hasName('bgRect');
      if (clickedOnEmpty) selectImage(null);
      return;
    }

    if (tool === 'rect' || tool === 'circle') {
      setDrawRect({ startX: pos.x, startY: pos.y, w: 0, h: 0 });
      return;
    }
    
    if (tool === 'crop') {
      
      return;
    }

    if (tool === 'magic-wand' && selectedId) {
      const imageNode = stage.findOne(`#image-${selectedId}`);
      if (imageNode && imageNode.image()) {
        const localPos = getRelativePointerPosition(imageNode);
        useEditorStore.getState().saveHistory();
        const imgObj = images.find(i => i.id === selectedId);
        if (imgObj && imgObj.url) {
           const imgNaturalWidth = imageNode.image().width;
           const imgNaturalHeight = imageNode.image().height;
           const currentCrop = imageNode.crop() || { x: 0, y: 0, width: imgNaturalWidth, height: imgNaturalHeight };
           const nx = currentCrop.x + (localPos.x / imageNode.width()) * currentCrop.width;
           const ny = currentCrop.y + (localPos.y / imageNode.height()) * currentCrop.height;
           const newUrl = await applyMagicWand(imgObj.url, nx, ny, toolOptions.tolerance);
           updateImage(selectedId, { url: newUrl });
        }
      }
      return;
    }

    if (tool === 'eraser' && selectedId) {
       setIsDrawing(true);
       const layerPos = getRelativePointerPosition(stage.findOne('#image-layer'));
       setDrawPath([layerPos.x, layerPos.y]);
       return;
    }

    if (tool === 'pen') {
       setIsDrawing(true);
       const layerPos = getRelativePointerPosition(stage.findOne('#image-layer'));
       setDrawPath([layerPos.x, layerPos.y]);
       return;
    }
  };

  const onMouseMove = (e: any) => {
    if (!isToolActive) return;
    const stage = e.target.getStage();
    const pos = stage.getPointerPosition();

    if (drawRect && (tool === 'rect' || tool === 'circle')) {
      setDrawRect({
        ...drawRect,
        w: pos.x - drawRect.startX,
        h: pos.y - drawRect.startY,
      });
    }

    if (isDrawing && tool === 'eraser' && selectedId) {
       const layerPos = getRelativePointerPosition(stage.findOne('#image-layer'));
       setDrawPath(prev => [...prev, layerPos.x, layerPos.y]);
    }

    if (isDrawing && tool === 'pen') {
       const layerPos = getRelativePointerPosition(stage.findOne('#image-layer'));
       setDrawPath(prev => [...prev, layerPos.x, layerPos.y]);
    }
  };

  const onMouseUp = async (e: any) => {
    if (!isToolActive) return;

    if (drawRect) {
      if (Math.abs(drawRect.w) > 5 && Math.abs(drawRect.h) > 5) {
         if (tool === 'rect' || tool === 'circle') {
             const adjustedW = tool === 'circle' ? Math.max(Math.abs(drawRect.w), Math.abs(drawRect.h)) * 2 : Math.abs(drawRect.w);
             const adjustedH = tool === 'circle' ? undefined : Math.abs(drawRect.h);
             addImage({
                id: `shape-${Date.now()}`,
                type: 'shape',
                shapeType: tool,
                x: drawRect.w < 0 ? drawRect.startX / stageScale + drawRect.w / stageScale : drawRect.startX / stageScale,
                y: drawRect.h < 0 ? drawRect.startY / stageScale + drawRect.h / stageScale : drawRect.startY / stageScale,
                width: adjustedW / stageScale,
                height: adjustedH ? adjustedH / stageScale : adjustedW / stageScale, 
                color: toolOptions.color,
                rotation: 0,
                filters: { ...defaultFilters }
             });
         }
      }
      setDrawRect(null);
      if (tool === 'rect' || tool === 'circle') useEditorStore.getState().setTool('select');
    }

    if (isDrawing && tool === 'eraser' && selectedId && drawPath.length >= 2) {
       const imgObj = images.find(i => i.id === selectedId);
       const stage = e.target.getStage();
       const imageNode = stage.findOne(`#image-${selectedId}`);
       if (imgObj && imgObj.url && imageNode && imageNode.image()) {
         useEditorStore.getState().saveHistory();
         const imgNaturalWidth = imageNode.image().width;
         const imgNaturalHeight = imageNode.image().height;
         const currentCrop = imageNode.crop() || { x: 0, y: 0, width: imgNaturalWidth, height: imgNaturalHeight };

         const absoluteToLocal = imageNode.getAbsoluteTransform().copy().invert();
         const imageLayer = stage.findOne('#image-layer');
         const layerToAbsolute = imageLayer.getAbsoluteTransform();
         
         const naturalPoints = [];
         for (let i = 0; i < drawPath.length; i += 2) {
            const stagePos = layerToAbsolute.point({ x: drawPath[i], y: drawPath[i+1] });
            const localPos = absoluteToLocal.point(stagePos);
            const nx = currentCrop.x + (localPos.x / imageNode.width()) * currentCrop.width;
            const ny = currentCrop.y + (localPos.y / imageNode.height()) * currentCrop.height;
            naturalPoints.push(nx, ny);
         }

         const stagePos0 = layerToAbsolute.point({ x: 0, y: 0 });
         const stagePos1 = layerToAbsolute.point({ x: toolOptions.size, y: 0 });
         const localPos0 = absoluteToLocal.point(stagePos0);
         const localPos1 = absoluteToLocal.point(stagePos1);
         
         const scaleX = currentCrop.width / imageNode.width();
         const scaleY = currentCrop.height / imageNode.height();
         
         const dx = (localPos1.x - localPos0.x) * scaleX;
         const dy = (localPos1.y - localPos0.y) * scaleY;
         const naturalSize = Math.hypot(dx, dy);

         console.log('Eraser path length:', drawPath.length, 'naturalSize:', naturalSize, 'naturalPoints:', naturalPoints.length); const newUrl = await applyEraserStroke(imgObj.url, naturalPoints, Math.max(1, naturalSize), imageNode.image().width, imageNode.image().height);
         if (newUrl) {
           updateImage(selectedId, { url: newUrl });
         }
         console.log('Eraser applied')
       }
    }

    if (isDrawing && tool === 'pen' && drawPath.length >= 2) {
         addImage({
            id: `drawing-${Date.now()}`,
            type: 'drawing',
            points: [...drawPath],
            color: toolOptions.color,
            strokeWidth: toolOptions.size,
            x: 0,
            y: 0,
            width: 0,
            height: 0,
            rotation: 0,
            filters: { ...defaultFilters }
         });
    }

    setIsDrawing(false);
      setDrawPath([]);
  };

  const gridLines = [];
  if (showGrid) {
    const spacing = 50;
    for (let i = 0; i < stageWidth / spacing; i++) gridLines.push(<Line key={`v${i}`} points={[Math.round(i * spacing), 0, Math.round(i * spacing), stageHeight]} stroke="#000000" strokeWidth={1} opacity={0.1} />);
    for (let j = 0; j < stageHeight / spacing; j++) gridLines.push(<Line key={`h${j}`} points={[0, Math.round(j * spacing), stageWidth, Math.round(j * spacing)]} stroke="#000000" strokeWidth={1} opacity={0.1} />);
  }

  const handleConfirmCrop = async () => {
    if (!cropRect || !selectedId) return;
    const imgObj = images.find(i => i.id === selectedId);
    if (imgObj && imgObj.url) {
       try {
         const newUrl = await applyDestructiveCrop(imgObj.url, cropRect.x - imgObj.x, cropRect.y - imgObj.y, cropRect.width, cropRect.height, imgObj.width, imgObj.height);
         useEditorStore.getState().saveHistory();
         updateImage(selectedId, {
           url: newUrl,
           width: cropRect.width,
           height: cropRect.height,
           x: cropRect.x,
           y: cropRect.y
         });
         useEditorStore.getState().setTool('select');
       } catch(err) { console.error('Crop failed', err); }
    }
  };

  return (
    <div className={`w-full h-full flex items-center justify-center rounded shadow-2xl relative border border-zinc-800 bg-zinc-900 overflow-hidden ${isToolActive ? 'cursor-crosshair' : ''}`}>
      <Stage
        width={stageWidth * stageScale}
        height={stageHeight * stageScale}
        scale={{ x: stageScale, y: stageScale }}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onTouchStart={onMouseDown}
        onTouchMove={onMouseMove}
        onTouchEnd={onMouseUp}
        className="bg-transparent canvas-container flex items-center justify-center"
      >
        <Layer>
          <Rect name="bgRect" x={0} y={0} width={stageWidth} height={stageHeight} fill={canvasBgColor} />
          {gridLines}
        </Layer>
        <Layer id="image-layer">
          {images.map((img) => (
            <KonvaImageNode
              key={img.id}
              node={img}
              isSelected={img.id === selectedId}
              isToolActive={isToolActive}
              onSelect={() => {
                if (!isToolActive || tool === 'eraser' || tool === 'magic-wand' || tool === 'crop') selectImage(img.id);
              }}
              onChange={(newAttrs) => {
                useEditorStore.getState().saveHistory();
                updateImage(img.id, newAttrs);
              }}
            />
          ))}
          
          {isDrawing && tool === 'eraser' && selectedId && (
            <Line points={drawPath} stroke="black" strokeWidth={toolOptions.size} lineCap="round" lineJoin="round" globalCompositeOperation="destination-out" listening={false} />
          )}

          {isDrawing && tool === 'pen' && (
            <Line points={drawPath} stroke={toolOptions.color} strokeWidth={toolOptions.size} lineCap="round" lineJoin="round" globalCompositeOperation="source-over" listening={false} />
          )}

          {drawRect && (tool === 'rect' || tool === 'circle') && (
             <Rect
               x={drawRect.startX / stageScale}
               y={drawRect.startY / stageScale}
               width={drawRect.w / stageScale}
               height={drawRect.h / stageScale}
               fill={"rgba(255,255,255,0.2)"}
               stroke={"#ffffff"}
               strokeWidth={2 / stageScale}
             />
          )}

          {tool === 'crop' && selectedId && (
            <CropOverlay 
               imageNode={images.find(img => img.id === selectedId)}
               stageScale={stageScale}
               stageWidth={stageWidth}
               stageHeight={stageHeight}
               cropRatio={cropRatio}
               cropRect={cropRect}
               onCropChange={setCropRect}
            />
          )}
        </Layer>
      </Stage>
      {tool === 'crop' && selectedId && cropRect && (
        <div className="absolute top-4 right-4 bg-zinc-900 border border-zinc-800 p-2 rounded shadow-2xl flex flex-col gap-2 z-50">
          <div className="text-[10px] uppercase font-bold tracking-widest text-zinc-400 text-center mb-1">Crop Action</div>
          <button onClick={handleConfirmCrop} className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold py-1.5 px-4 rounded transition-colors">
            Confirm Crop
          </button>
          <button onClick={() => useEditorStore.getState().setTool('select')} className="bg-zinc-700 hover:bg-zinc-600 text-white text-xs font-bold py-1.5 px-4 rounded transition-colors">
            Cancel
          </button>
        </div>
      )}
    </div>
  );
};
