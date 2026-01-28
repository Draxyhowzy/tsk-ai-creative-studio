
export type AppView = 'create' | 'edit' | 'gallery' | 'history';

export interface Sticker {
  id: string;
  type: 'emoji' | 'shape';
  content: string;
  x: number;
  y: number;
  size: number;
  rotation: number;
}

export interface OverlayImage {
  id: string;
  src: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
}

export interface TextOverlay {
  id: string;
  content: string;
  x: number;
  y: number;
  fontSize: number;
  color: string;
  fontFamily: string;
}

export interface ImageFilter {
  brightness: number;
  contrast: number;
  saturate: number;
  grayscale: number;
  sepia: number;
  blur: number;
  hueRotate: number;
}

export interface ProjectState {
  originalImage: string | null;
  generatedImage: string | null;
  stickers: Sticker[];
  overlayImages: OverlayImage[];
  textOverlays: TextOverlay[];
  filters: ImageFilter;
  watermark: boolean;
  selectedMusic: string | null;
}

export const DEFAULT_FILTERS: ImageFilter = {
  brightness: 100,
  contrast: 100,
  saturate: 100,
  grayscale: 0,
  sepia: 0,
  blur: 0,
  hueRotate: 0,
};
