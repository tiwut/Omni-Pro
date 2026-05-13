import { create } from 'zustand';

export type FilterState = {
  brightness: number;
  contrast: number;
  blurRadius: number;
  saturation: number;
  hue: number;
  sepia: boolean;
  grayscale: boolean;
  invert: boolean;
  pixelate: number;
  noise: number;
  posterize: number;
  tint: string;
  vignetteIntensity: number;
  vignetteFeather: number;
};

export const defaultFilters: FilterState = {
  brightness: 0,
  contrast: 0,
  blurRadius: 0,
  saturation: 0,
  hue: 0,
  sepia: false,
  grayscale: false,
  invert: false,
  pixelate: 1,
  noise: 0,
  posterize: 255,
  tint: '#ffffff',
  vignetteIntensity: 0,
  vignetteFeather: 0.5,
};

export type ImageNode = {
  id: string;
  type?: 'image' | 'text' | 'shape' | 'drawing';
  shapeType?: 'rect' | 'circle';
  points?: number[]; 
  url?: string;
  originalUrl?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  isBackground?: boolean;
  filters: FilterState;
  
  text?: string;
  isText?: boolean;
  color?: string; 
  fontSize?: number;
  fontFamily?: string;
  fontStyle?: string;
  textAlign?: string;
  
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
  visible?: boolean;
  blendMode?: string;
  
  flipX?: boolean;
  flipY?: boolean;
  
  shadowColor?: string;
  shadowBlur?: number;
  shadowOffsetX?: number;
  shadowOffsetY?: number;
  shadowOpacity?: number;

  metadata?: any;
  crop?: { x: number; y: number; width: number; height: number };
};

export type ToolType = 'select' | 'crop' | 'eraser' | 'magic-wand' | 'pen' | 'rect' | 'circle';

type AppState = {
  images: ImageNode[];
  selectedId: string | null;
  stageWidth: number;
  stageHeight: number;
  stageScale: number;
  isCollageMode: boolean;
  cropMode: boolean;
  tool: ToolType;
  toolOptions: { size: number; tolerance: number; color: string };
  canvasBgColor: string;
  showGrid: boolean;

  cropRect: {x: number, y: number, width: number, height: number} | null;
  cropRatio: number | 'free';
};

type EditorStore = AppState & {
  history: AppState[];
  historyStep: number;
  
  
  addImage: (node: Partial<ImageNode>) => void;
  updateImage: (id: string, attrs: Partial<ImageNode>) => void;
  removeImage: (id: string) => void;
  selectImage: (id: string | null) => void;
  duplicateImage: (id: string) => void;
  setStageSize: (width: number, height: number) => void;
  setStageScale: (scale: number) => void;
  setCollageMode: (enabled: boolean) => void;
  setCropMode: (enabled: boolean) => void;
  setTool: (tool: ToolType) => void;
  setToolOptions: (opts: Partial<AppState['toolOptions']>) => void;
  setCanvasBgColor: (color: string) => void;
  setShowGrid: (show: boolean) => void;

  setCropRect: (rect: {x: number, y: number, width: number, height: number} | null) => void;
  setCropRatio: (ratio: number | 'free') => void;
  
  
  bringToFront: (id: string) => void;
  sendToBack: (id: string) => void;
  bringForward: (id: string) => void;
  sendBackward: (id: string) => void;
  reorderLayer: (id: string, newIndex: number) => void;
  mergeDown: (id: string) => void;
  
  alignLayer: (id: string, alignment: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => void;
  
  
  undo: () => void;
  redo: () => void;
  saveHistory: () => void;
  
  loadProject: (jsonStr: string) => void;
  exportProject: () => string;
};

export const useEditorStore = create<EditorStore>((set, get) => ({
  images: [],
  selectedId: null,
  stageWidth: 800,
  stageHeight: 600,
  stageScale: 1,
  isCollageMode: false,
  cropMode: false,
  tool: 'select',
  toolOptions: { size: 20, tolerance: 30, color: '#f97316' },
  canvasBgColor: '#ffffff',
  showGrid: false,
  cropRect: null,
  cropRatio: 'free',
  
  history: [],
  historyStep: -1,

  saveHistory: () => {
    const state = get();
    const currentState: AppState = {
      images: JSON.parse(JSON.stringify(state.images)),
      selectedId: state.selectedId,
      stageWidth: state.stageWidth,
      stageHeight: state.stageHeight,
      stageScale: state.stageScale,
      isCollageMode: state.isCollageMode,
      cropMode: state.cropMode,
      tool: state.tool,
      toolOptions: state.toolOptions,
      canvasBgColor: state.canvasBgColor,
      showGrid: state.showGrid,
      cropRect: state.cropRect,
      cropRatio: state.cropRatio
    };
    
    const newHistory = state.history.slice(0, state.historyStep + 1);
    newHistory.push(currentState);
    
    set({
      history: newHistory,
      historyStep: newHistory.length - 1
    });
  },

  addImage: (node) => {
    get().saveHistory();
    set((state) => ({ images: [...state.images, node as ImageNode], selectedId: node.id || null }));
  },

  updateImage: (id, attrs) => {
    set((state) => ({
      images: state.images.map((img) => (img.id === id ? { ...img, ...attrs } : img))
    }));
  },

  removeImage: (id) => {
    get().saveHistory();
    set((state) => ({
      images: state.images.filter((img) => img.id !== id),
      selectedId: state.selectedId === id ? null : state.selectedId
    }));
  },

  selectImage: (selectedId) => set({ selectedId, tool: get().tool === 'crop' ? 'select' : get().tool }),

  duplicateImage: (id) => {
    get().saveHistory();
    set((state) => {
      const idx = state.images.findIndex(img => img.id === id);
      if (idx === -1) return state;
      const original = state.images[idx];
      const newImg = { ...JSON.parse(JSON.stringify(original)), id: `layer-${Date.now()}`, x: original.x + 20, y: original.y + 20 };
      const newImages = [...state.images];
      newImages.splice(idx + 1, 0, newImg);
      return { images: newImages, selectedId: newImg.id };
    });
  },

  setStageSize: (stageWidth, stageHeight) => set({ stageWidth, stageHeight }),
  
  setStageScale: (stageScale) => set({ stageScale }),

  setCollageMode: (isCollageMode) => {
    get().saveHistory();
    set({ isCollageMode });
  },

  setCropMode: (cropMode) => set({ cropMode, tool: cropMode ? 'crop' : 'select' }),
  setTool: (tool) => set({ tool, cropMode: tool === 'crop', selectedId: (tool === 'eraser' || tool === 'magic-wand' || tool === 'crop') ? get().selectedId : null }),
  setToolOptions: (opts) => set((s) => ({ toolOptions: { ...s.toolOptions, ...opts } })),
  setCanvasBgColor: (canvasBgColor) => {
    get().saveHistory();
    set({ canvasBgColor });
  },
  setShowGrid: (showGrid) => set({ showGrid }),

  setCropRect: (cropRect) => set({ cropRect }),
  setCropRatio: (cropRatio) => set({ cropRatio }),

  bringToFront: (id) => {
    get().saveHistory();
    set((state) => {
      const idx = state.images.findIndex(img => img.id === id);
      if (idx === -1 || idx === state.images.length - 1) return state;
      const newImages = [...state.images];
      const [item] = newImages.splice(idx, 1);
      newImages.push(item);
      return { images: newImages };
    });
  },

  sendToBack: (id) => {
    get().saveHistory();
    set((state) => {
      const idx = state.images.findIndex(img => img.id === id);
      if (idx <= 0) return state;
      const newImages = [...state.images];
      const [item] = newImages.splice(idx, 1);
      newImages.unshift(item);
      return { images: newImages };
    });
  },

  bringForward: (id) => {
    get().saveHistory();
    set((state) => {
      const idx = state.images.findIndex(img => img.id === id);
      if (idx === -1 || idx === state.images.length - 1) return state;
      const newImages = [...state.images];
      [newImages[idx], newImages[idx + 1]] = [newImages[idx + 1], newImages[idx]];
      return { images: newImages };
    });
  },

  sendBackward: (id) => {
    get().saveHistory();
    set((state) => {
      const idx = state.images.findIndex(img => img.id === id);
      if (idx <= 0) return state;
      const newImages = [...state.images];
      [newImages[idx - 1], newImages[idx]] = [newImages[idx], newImages[idx - 1]];
      return { images: newImages };
    });
  },

  reorderLayer: (id, newIndex) => {
    get().saveHistory();
    set((state) => {
      const idx = state.images.findIndex(img => img.id === id);
      if (idx === -1 || idx === newIndex) return state;
      const newImages = [...state.images];
      const [item] = newImages.splice(idx, 1);
      newImages.splice(newIndex, 0, item);
      return { images: newImages };
    });
  },

  mergeDown: (id) => {
    
    
    
    
  },

  alignLayer: (id, alignment) => {
    get().saveHistory();
    set((state) => {
      const idx = state.images.findIndex(img => img.id === id);
      if (idx === -1) return state;
      const img = state.images[idx];
      const newImages = [...state.images];
      let newX = img.x;
      let newY = img.y;
      
      switch (alignment) {
        case 'left': newX = 0; break;
        case 'center': newX = (state.stageWidth - img.width) / 2; break;
        case 'right': newX = state.stageWidth - img.width; break;
        case 'top': newY = 0; break;
        case 'middle': newY = (state.stageHeight - img.height) / 2; break;
        case 'bottom': newY = state.stageHeight - img.height; break;
      }
      
      newImages[idx] = { ...img, x: newX, y: newY };
      return { images: newImages };
    });
  },

  undo: () => {
    const { historyStep, history } = get();
    if (historyStep > 0) {
      const step = historyStep - 1;
      const previousState = history[step];
      set({ ...previousState, historyStep: step });
    }
  },

  redo: () => {
    const { historyStep, history } = get();
    if (historyStep < history.length - 1) {
      const step = historyStep + 1;
      const nextState = history[step];
      set({ ...nextState, historyStep: step });
    }
  },

  loadProject: (jsonStr) => {
    try {
      const data = JSON.parse(jsonStr);
      set({
        ...data,
        tool: 'select',
        history: [],
        historyStep: -1,
        selectedId: null
      });
    } catch(e) { console.error('Failed to parse project'); }
  },

  exportProject: () => {
    const state = get();
    return JSON.stringify({
      images: state.images,
      stageWidth: state.stageWidth,
      stageHeight: state.stageHeight,
      canvasBgColor: state.canvasBgColor,
    });
  }
}));
