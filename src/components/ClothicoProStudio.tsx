import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  X,
  Undo2,
  Redo2,
  Eye,
  Download,
  Upload,
  Type,
  Layers,
  Star,
  Maximize2,
  Trash2,
  Copy,
  AlignCenter,
  Check,
  Wand2,
} from 'lucide-react';
import { BRAND_INFO } from '../data/products';

type GarmentKey = 'oversized' | 'regular' | 'hoodie';
type ViewSide = 'front' | 'back' | 'left' | 'right';
type PrintMethodKey = 'dtf' | 'screen' | 'puff' | 'vintage' | 'embroidery';
type ToolTab = 'upload' | 'text' | 'graphics' | 'layers';

interface DesignElement {
  id: string;
  type: 'image' | 'graphic' | 'text';
  name?: string;
  src?: string;
  naturalWidth?: number;
  naturalHeight?: number;
  svg?: string;
  text?: string;
  font?: string;
  color?: string;
  strokeColor?: string;
  strokeWidth?: number;
  letterSpacing?: number;
  bold?: boolean;
  italic?: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  visible: boolean;
}

interface PrintZone {
  left: number;
  top: number;
  width: number;
  height: number;
  physicalInches: number;
}

interface ByoPhoto {
  img: HTMLImageElement;
  src: string;
  scale: number;
  panX: number;
  panY: number;
}

const STUDIO_PRODUCTS: Record<GarmentKey, { name: string; gsm: string; price: number }> = {
  oversized: { name: 'Oversized Tee', gsm: '240 GSM Cotton', price: 799 },
  regular: { name: 'Regular Tee', gsm: '180 GSM Cotton', price: 599 },
  hoodie: { name: 'Heavyweight Hoodie', gsm: '350 GSM Fleece', price: 1499 },
};

const STUDIO_COLORS = [
  { name: 'Matte Black', hex: '#161618' },
  { name: 'Off-White', hex: '#F3F2EE' },
  { name: 'Crimson Red', hex: '#B91C1C' },
  { name: 'Sand Beige', hex: '#C8A98E' },
  { name: 'Navy Blue', hex: '#1E293B' },
  { name: 'Forest Green', hex: '#1B4332' },
  { name: 'Heather Grey', hex: '#6B7280' },
];

const PRINT_METHODS: Record<PrintMethodKey, { name: string; price: number; filter: string }> = {
  dtf: { name: 'DTF Print', price: 0, filter: '' },
  screen: { name: 'Screen Print', price: 80, filter: 'contrast(1.05)' },
  puff: { name: 'Puff Print', price: 150, filter: 'drop-shadow(0 2px 1.5px rgba(0,0,0,0.45)) contrast(1.06)' },
  vintage: { name: 'Vintage Wash', price: 120, filter: 'contrast(0.88) saturate(0.82) sepia(0.08)' },
  embroidery: { name: '3D Embroidery', price: 250, filter: 'drop-shadow(0.5px 1.5px 1px rgba(0,0,0,0.6)) contrast(1.12) saturate(1.1)' },
};

const DEFAULT_ZONES: Record<ViewSide, PrintZone> = {
  front: { left: 155, top: 140, width: 190, height: 245, physicalInches: 12 },
  back: { left: 155, top: 135, width: 190, height: 260, physicalInches: 12 },
  left: { left: 195, top: 185, width: 110, height: 155, physicalInches: 4.5 },
  right: { left: 195, top: 185, width: 110, height: 155, physicalInches: 4.5 },
};

const GRAPHICS = [
  { id: 'mountain', name: 'Himalayan Peak', svg: `<svg viewBox="0 0 100 100" fill="currentColor"><path d="M5 82 L38 24 L56 54 L68 38 L95 82 Z M38 34 L28 52 L38 47 L46 54 Z"/><rect x="10" y="86" width="80" height="4" rx="2"/></svg>` },
  { id: 'crown', name: 'Street Crown', svg: `<svg viewBox="0 0 100 100" fill="currentColor"><path d="M12 72 L8 28 L32 48 L50 20 L68 48 L92 28 L88 72 Z M14 78 H86 V85 H14 Z"/></svg>` },
  { id: 'lightning', name: 'High Voltage', svg: `<svg viewBox="0 0 100 100" fill="currentColor"><path d="M58 6 L18 56 H46 L38 94 L82 42 H54 Z"/></svg>` },
  { id: 'starburst', name: 'Y2K Starburst', svg: `<svg viewBox="0 0 100 100" fill="currentColor"><path d="M50 4 L58 38 L96 50 L58 62 L50 96 L42 62 L4 50 L42 38 Z"/></svg>` },
  { id: 'lotus', name: 'Heritage Lotus', svg: `<svg viewBox="0 0 100 100" fill="currentColor"><path d="M50 14 C62 32 62 56 50 74 C38 56 38 32 50 14 Z M50 74 C70 64 84 48 86 30 C70 36 58 50 50 74 Z M50 74 C30 64 16 48 14 30 C30 36 42 50 50 74 Z M22 80 H78 C72 86 28 86 22 80 Z"/></svg>` },
  { id: 'retrosun', name: 'Retro Sun', svg: `<svg viewBox="0 0 100 100" fill="currentColor"><path d="M14 54 A36 36 0 0 1 86 54 Z M16 61 H84 V66 H16 Z M22 72 H78 V77 H22 Z M32 83 H68 V88 H32 Z"/></svg>` },
  { id: 'flame', name: 'Studio Flame', svg: `<svg viewBox="0 0 100 100" fill="currentColor"><path d="M52 8 C66 26 80 42 80 62 C80 80 66 92 50 92 C32 92 20 78 20 60 C20 46 28 34 36 26 C35 38 42 42 42 42 C40 28 46 16 52 8 Z M50 82 C58 82 64 75 64 66 C64 58 58 50 52 44 C48 52 40 58 40 68 C40 76 44 82 50 82 Z"/></svg>` },
  { id: 'globe', name: 'Minimal Globe', svg: `<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="5"><circle cx="50" cy="50" r="38"/><ellipse cx="50" cy="50" rx="18" ry="38"/><line x1="12" y1="50" x2="88" y2="50"/><path d="M19 30 Q50 40 81 30"/><path d="M19 70 Q50 60 81 70"/></svg>` },
];

const uid = () => 'el_' + Math.random().toString(36).slice(2, 9);
const formatINR = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');

function loadImage(src: string, useCors = true): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (useCors) img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function removeWhiteBg(img: HTMLImageElement, threshold = 236): string {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth || img.width;
  c.height = img.naturalHeight || img.height;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0);
  const imgData = ctx.getImageData(0, 0, c.width, c.height);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    if (r > threshold && g > threshold && b > threshold) {
      d[i + 3] = 0;
    } else if (r > threshold - 22 && g > threshold - 22 && b > threshold - 22) {
      const avg = (r + g + b) / 3;
      d[i + 3] = Math.round(((threshold - avg) / 22) * d[i + 3]);
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return c.toDataURL('image/png');
}

function drawShadedGarment(
  ctx: CanvasRenderingContext2D,
  product: GarmentKey,
  view: ViewSide,
  color: string,
  width = 1000,
  height = 1160
) {
  ctx.save();
  ctx.clearRect(0, 0, width, height);
  ctx.scale(width / 500, height / 580);
  const isLight = ['#F3F2EE', '#C8A98E'].includes(color);
  const strokeCol = isLight ? 'rgba(0,0,0,0.2)' : 'rgba(239,233,222,0.14)';

  function traceSilhouette() {
    ctx.beginPath();
    if (view === 'left' || view === 'right') {
      if (view === 'right') {
        ctx.translate(500, 0);
        ctx.scale(-1, 1);
      }
      ctx.moveTo(185, 85);
      ctx.bezierCurveTo(235, 65, 295, 72, 325, 110);
      ctx.lineTo(355, 465);
      ctx.bezierCurveTo(355, 480, 340, 492, 315, 495);
      ctx.lineTo(185, 495);
      ctx.bezierCurveTo(160, 492, 148, 480, 148, 465);
      ctx.lineTo(165, 120);
      ctx.bezierCurveTo(168, 100, 175, 90, 185, 85);
      ctx.closePath();
    } else if (product === 'hoodie') {
      ctx.moveTo(175, 98);
      ctx.lineTo(108, 130);
      ctx.lineTo(42, 395);
      ctx.lineTo(88, 412);
      ctx.lineTo(134, 252);
      ctx.lineTo(134, 515);
      ctx.quadraticCurveTo(250, 532, 366, 515);
      ctx.lineTo(366, 252);
      ctx.lineTo(412, 412);
      ctx.lineTo(458, 395);
      ctx.lineTo(392, 130);
      ctx.lineTo(325, 98);
      ctx.closePath();
    } else {
      const isOver = product === 'oversized';
      const sleeveOutX = isOver ? 44 : 74;
      const sleeveBotY = isOver ? 295 : 258;
      const bodyLeft = isOver ? 124 : 138;
      const bodyRight = isOver ? 376 : 362;
      ctx.moveTo(192, 84);
      ctx.lineTo(105, 112);
      ctx.lineTo(sleeveOutX, sleeveBotY);
      ctx.lineTo(bodyLeft - 14, sleeveBotY + 26);
      ctx.lineTo(bodyLeft, 245);
      ctx.lineTo(bodyLeft, 520);
      ctx.quadraticCurveTo(250, 532, bodyRight, 520);
      ctx.lineTo(bodyRight, 245);
      ctx.lineTo(bodyRight + 14, sleeveBotY + 26);
      ctx.lineTo(500 - sleeveOutX, sleeveBotY);
      ctx.lineTo(395, 112);
      ctx.lineTo(308, 84);
      ctx.quadraticCurveTo(250, 112, 192, 84);
      ctx.closePath();
    }
  }

  traceSilhouette();
  ctx.fillStyle = color;
  ctx.fill();

  ctx.save();
  ctx.clip();

  const cylGrad = ctx.createLinearGradient(50, 0, 450, 0);
  cylGrad.addColorStop(0, isLight ? 'rgba(0,0,0,0.22)' : 'rgba(0,0,0,0.45)');
  cylGrad.addColorStop(0.24, isLight ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.12)');
  cylGrad.addColorStop(0.5, isLight ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.06)');
  cylGrad.addColorStop(0.76, isLight ? 'rgba(255,255,255,0.24)' : 'rgba(255,255,255,0.1)');
  cylGrad.addColorStop(1, isLight ? 'rgba(0,0,0,0.24)' : 'rgba(0,0,0,0.48)');
  ctx.fillStyle = cylGrad;
  ctx.fillRect(0, 0, 500, 580);

  const topGrad = ctx.createRadialGradient(250, 150, 30, 250, 260, 320);
  topGrad.addColorStop(0, isLight ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.11)');
  topGrad.addColorStop(1, 'rgba(0,0,0,0.25)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, 500, 580);

  ctx.fillStyle = isLight ? 'rgba(0,0,0,0.025)' : 'rgba(255,255,255,0.025)';
  for (let y = 70; y < 530; y += 4) {
    for (let x = 40; x < 460; x += 6) {
      if ((x + y) % 12 === 0) ctx.fillRect(x, y, 2, 1);
    }
  }

  if (view === 'front' || view === 'back') {
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.filter = 'blur(3px)';
    ctx.beginPath();
    ctx.moveTo(138, 255); ctx.quadraticCurveTo(175, 290, 154, 375);
    ctx.moveTo(362, 255); ctx.quadraticCurveTo(325, 290, 346, 375);
    ctx.moveTo(210, 480); ctx.quadraticCurveTo(225, 420, 218, 360);
    ctx.moveTo(295, 485); ctx.quadraticCurveTo(280, 425, 288, 370);
    ctx.stroke();
    ctx.filter = 'none';
  }

  if (view === 'front' || view === 'back') {
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(120, 506); ctx.quadraticCurveTo(250, 520, 380, 506);
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.fillRect(145, 455, 215, 42);
  }

  if (product === 'hoodie' && view === 'front') {
    ctx.beginPath();
    ctx.moveTo(168, 392); ctx.lineTo(332, 392); ctx.lineTo(344, 488); ctx.lineTo(156, 488);
    ctx.closePath();
    ctx.fillStyle = color; ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fill();
    ctx.strokeStyle = strokeCol; ctx.lineWidth = 1.5; ctx.stroke();
  }
  ctx.restore();

  traceSilhouette();
  ctx.strokeStyle = strokeCol;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  if (product === 'hoodie' && (view === 'front' || view === 'back')) {
    ctx.beginPath();
    if (view === 'front') {
      ctx.moveTo(175, 98);
      ctx.bezierCurveTo(175, 40, 210, 22, 250, 22);
      ctx.bezierCurveTo(290, 22, 325, 40, 325, 98);
      ctx.bezierCurveTo(302, 126, 275, 134, 250, 134);
      ctx.bezierCurveTo(225, 134, 198, 126, 175, 98);
      ctx.fillStyle = color; ctx.fill();
      ctx.strokeStyle = strokeCol; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(198, 98);
      ctx.bezierCurveTo(202, 58, 225, 46, 250, 46);
      ctx.bezierCurveTo(275, 46, 298, 58, 302, 98);
      ctx.bezierCurveTo(282, 118, 218, 118, 198, 98);
      ctx.fillStyle = 'rgba(0,0,0,0.34)'; ctx.fill();
      ctx.strokeStyle = isLight ? '#52525B' : '#D4D4D8';
      ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(228, 126); ctx.lineTo(223, 188);
      ctx.moveTo(272, 126); ctx.lineTo(277, 188);
      ctx.stroke();
    } else {
      ctx.moveTo(175, 102);
      ctx.bezierCurveTo(175, 38, 205, 22, 250, 22);
      ctx.bezierCurveTo(295, 22, 325, 38, 325, 102);
      ctx.bezierCurveTo(325, 142, 292, 162, 250, 165);
      ctx.bezierCurveTo(208, 162, 175, 142, 175, 102);
      ctx.fillStyle = color; ctx.fill();
      ctx.strokeStyle = strokeCol; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(250, 22); ctx.lineTo(250, 164); ctx.stroke();
    }
  } else if (view === 'front' || view === 'back') {
    if (view === 'front') {
      ctx.beginPath();
      ctx.moveTo(192, 84);
      ctx.quadraticCurveTo(250, 134, 308, 84);
      ctx.quadraticCurveTo(250, 105, 192, 84);
      ctx.fillStyle = 'rgba(0,0,0,0.36)'; ctx.fill();
      ctx.beginPath();
      ctx.moveTo(188, 82); ctx.quadraticCurveTo(250, 142, 312, 82);
      ctx.strokeStyle = strokeCol; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(192, 84); ctx.quadraticCurveTo(250, 104, 308, 84);
      ctx.strokeStyle = strokeCol; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.stroke();
    }
  }

  ctx.restore();
}

interface ClothicoProStudioProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ClothicoProStudio: React.FC<ClothicoProStudioProps> = ({
  isOpen,
  onClose,
}) => {
  const [garmentMode, setGarmentMode] = useState<'builtin' | 'byo'>('builtin');
  const [product, setProduct] = useState<GarmentKey>('oversized');
  const [color, setColor] = useState(STUDIO_COLORS[0].hex);
  const [colorName, setColorName] = useState(STUDIO_COLORS[0].name);
  const [view, setView] = useState<ViewSide>('front');
  const [printMethod, setPrintMethod] = useState<PrintMethodKey>('dtf');
  const [fabricBlend, setFabricBlend] = useState(85);
  const [size, setSize] = useState('L');
  const [qty, setQty] = useState(1);
  const [activeTab, setActiveTab] = useState<ToolTab>('upload');
  const [showSafeZone, setShowSafeZone] = useState(true);
  const [adjustingZone, setAdjustingZone] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [printZones, setPrintZones] = useState<Record<ViewSide, PrintZone>>(
    () => JSON.parse(JSON.stringify(DEFAULT_ZONES))
  );
  const [designs, setDesigns] = useState<Record<ViewSide, DesignElement[]>>({
    front: [],
    back: [],
    left: [],
    right: [],
  });
  const [history, setHistory] = useState<Record<ViewSide, DesignElement[]>[]>([
    { front: [], back: [], left: [], right: [] },
  ]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [byoPhotos, setByoPhotos] = useState<Record<ViewSide, ByoPhoto | null>>({
    front: null,
    back: null,
    left: null,
    right: null,
  });

  // Text & graphics controls
  const [textInput, setTextInput] = useState('जम्मू');
  const [textFont, setTextFont] = useState("'Noto Sans Devanagari', sans-serif");
  const [textColor, setTextColor] = useState('#EFE9DE');
  const [strokeColor, setStrokeColor] = useState('#000000');
  const [strokeWidth, setStrokeWidth] = useState(0);
  const [letterSpacing, setLetterSpacing] = useState(0);
  const [graphicColor, setGraphicColor] = useState('#EFE9DE');

  // BYO URL input
  const [byoUrlInput, setByoUrlInput] = useState('');
  const [byoCorsErr, setByoCorsErr] = useState(false);

  // Modals / Status
  const [toast, setToast] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewFront, setPreviewFront] = useState('');
  const [previewBack, setPreviewBack] = useState('');
  const [orderOpen, setOrderOpen] = useState(false);
  const [orderThumb, setOrderThumb] = useState('');
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custNotes, setCustNotes] = useState('');
  const [stageScale, setStageScale] = useState(1);

  const viewportRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const printZoneRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    mode: 'drag' | 'resize' | 'rotate' | 'zone-drag' | 'zone-resize';
    corner?: string;
    id?: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
    centerX?: number;
    centerY?: number;
    moved: boolean;
  } | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((t) => (t === msg ? null : t)), 2800);
  }, []);

  const pushHistory = useCallback(
    (nextDesigns: Record<ViewSide, DesignElement[]>) => {
      const cloned = JSON.parse(JSON.stringify(nextDesigns));
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1);
        sliced.push(cloned);
        if (sliced.length > 35) sliced.shift();
        setHistoryIndex(sliced.length - 1);
        return sliced;
      });
    },
    [historyIndex]
  );

  // Lock body scroll & ESC close
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (previewOpen) setPreviewOpen(false);
        else if (orderOpen) setOrderOpen(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, previewOpen, orderOpen, onClose]);

  // Fit stage to viewport
  useEffect(() => {
    if (!isOpen || !viewportRef.current) return;
    const updateScale = () => {
      if (!viewportRef.current) return;
      const vw = viewportRef.current.clientWidth - 24;
      const vh = viewportRef.current.clientHeight - 24;
      if (vw <= 0 || vh <= 0) return;
      setStageScale(Math.min(vw / 500, vh / 580, 1.02));
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(viewportRef.current);
    return () => ro.disconnect();
  }, [isOpen]);

  const renderGarmentToCtx = useCallback(
    (ctx: CanvasRenderingContext2D, viewName: ViewSide, w = 1000, h = 1160) => {
      ctx.clearRect(0, 0, w, h);
      const byo = byoPhotos[viewName];
      if (garmentMode === 'byo' && byo) {
        const baseScale = Math.min(w / byo.img.width, h / byo.img.height) * 0.92;
        const finalScale = baseScale * (byo.scale / 100);
        const dw = byo.img.width * finalScale;
        const dh = byo.img.height * finalScale;
        ctx.drawImage(
          byo.img,
          (w - dw) / 2 + byo.panX * (w / 500),
          (h - dh) / 2 + byo.panY * (h / 580),
          dw,
          dh
        );
        return;
      }
      drawShadedGarment(ctx, product, viewName, color, w, h);
    },
    [garmentMode, byoPhotos, product, color]
  );

  // Redraw canvas whenever garment/view/color/ai/byo changes
  useEffect(() => {
    if (!isOpen || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (ctx) renderGarmentToCtx(ctx, view, 1000, 1160);
  }, [isOpen, view, renderGarmentToCtx]);

  const getBlendStyle = () => {
    const b = fabricBlend / 100;
    const isLight =
      garmentMode === 'byo' || ['#F3F2EE', '#C8A98E', '#6B7280'].includes(color);
    if (b < 0.1) return { mixBlendMode: 'normal' as const, opacityFactor: 1 };
    return {
      mixBlendMode: (isLight && b > 0.45 ? 'multiply' : 'normal') as 'multiply' | 'normal',
      opacityFactor: 1 - b * 0.14,
    };
  };

  const renderCompositeMockup = async (viewName: ViewSide, scale = 2) => {
    const canvas = document.createElement('canvas');
    canvas.width = 500 * scale;
    canvas.height = 580 * scale;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#12110F';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    renderGarmentToCtx(ctx, viewName, canvas.width, canvas.height);
    const zone = printZones[viewName];
    const blend = getBlendStyle();

    for (const item of designs[viewName]) {
      if (!item.visible) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0.1, item.opacity * blend.opacityFactor);
      if (blend.mixBlendMode === 'multiply') ctx.globalCompositeOperation = 'multiply';
      const cx = (zone.left + item.x + item.width / 2) * scale;
      const cy = (zone.top + item.y + item.height / 2) * scale;
      ctx.translate(cx, cy);
      ctx.rotate((item.rotation * Math.PI) / 180);
      const w = item.width * scale;
      const h = item.height * scale;

      if (item.type === 'image' && item.src) {
        const img = await loadImage(item.src, false);
        ctx.drawImage(img, -w / 2, -h / 2, w, h);
      } else if (item.type === 'graphic' && item.svg) {
        const colored = item.svg.replace(/currentColor/g, item.color || '#EFE9DE');
        const blob = new Blob([colored], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const img = await loadImage(url, false);
        ctx.drawImage(img, -w / 2, -h / 2, w, h);
        URL.revokeObjectURL(url);
      } else if (item.type === 'text' && item.text) {
        const fs = Math.max(12, Math.round(item.height * 0.58)) * scale;
        ctx.font = `${item.italic ? 'italic ' : ''}${item.bold ? '800 ' : '500 '}${fs}px ${item.font || 'Inter'}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (item.strokeWidth && item.strokeWidth > 0) {
          ctx.lineWidth = item.strokeWidth * scale * 2;
          ctx.strokeStyle = item.strokeColor || '#000';
          ctx.strokeText(item.text, 0, 0);
        }
        ctx.fillStyle = item.color || '#EFE9DE';
        ctx.fillText(item.text, 0, 0);
      }
      ctx.restore();
    }
    return canvas.toDataURL('image/png');
  };

  // Drag / Resize / Rotate pointer events
  useEffect(() => {
    if (!isOpen) return;
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const dx = (e.clientX - d.startX) / stageScale;
      const dy = (e.clientY - d.startY) / stageScale;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) d.moved = true;

      if (d.mode === 'zone-drag') {
        setPrintZones((prev) => {
          const z = prev[view];
          return {
            ...prev,
            [view]: {
              ...z,
              left: Math.max(20, Math.min(460 - z.width, Math.round(d.origX + dx))),
              top: Math.max(20, Math.min(540 - z.height, Math.round(d.origY + dy))),
            },
          };
        });
        return;
      }
      if (d.mode === 'zone-resize') {
        setPrintZones((prev) => ({
          ...prev,
          [view]: {
            ...prev[view],
            width: Math.max(60, Math.min(420, Math.round(d.origW + dx))),
            height: Math.max(60, Math.min(460, Math.round(d.origH + dy))),
          },
        }));
        return;
      }

      if (!d.id) return;
      setDesigns((prev) => ({
        ...prev,
        [view]: prev[view].map((item) => {
          if (item.id !== d.id) return item;
          if (d.mode === 'drag') {
            return { ...item, x: d.origX + dx, y: d.origY + dy };
          }
          if (d.mode === 'resize') {
            let nw = d.origW, nh = d.origH, nx = d.origX, ny = d.origY;
            if (d.corner?.includes('e')) nw = Math.max(28, d.origW + dx);
            if (d.corner?.includes('s')) nh = Math.max(24, d.origH + dy);
            if (d.corner?.includes('w')) { nw = Math.max(28, d.origW - dx); nx = d.origX + (d.origW - nw); }
            if (d.corner?.includes('n')) { nh = Math.max(24, d.origH - dy); ny = d.origY + (d.origH - nh); }
            return { ...item, x: nx, y: ny, width: nw, height: nh };
          }
          if (d.mode === 'rotate' && d.centerX !== undefined && d.centerY !== undefined) {
            const angle = Math.atan2(e.clientY - d.centerY, e.clientX - d.centerX) * (180 / Math.PI) + 90;
            return { ...item, rotation: Math.round(angle) };
          }
          return item;
        }),
      }));
    };
    const onUp = () => {
      if (dragRef.current?.moved && dragRef.current.id) {
        setDesigns((latest) => {
          pushHistory(latest);
          return latest;
        });
      }
      dragRef.current = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [isOpen, stageScale, view, pushHistory]);

  const handleUploadArtwork = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const src = ev.target?.result as string;
      const img = await loadImage(src, false);
      const zone = printZones[view];
      const ratio = img.naturalWidth / Math.max(1, img.naturalHeight);
      const w = Math.min(zone.width * 0.75, 145);
      const h = w / ratio;
      const el: DesignElement = {
        id: uid(),
        type: 'image',
        name: file.name,
        src,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
        x: (zone.width - w) / 2,
        y: (zone.height - h) / 2,
        width: w,
        height: h,
        rotation: 0,
        opacity: 1,
        visible: true,
      };
      const next = { ...designs, [view]: [...designs[view], el] };
      setDesigns(next);
      setSelectedId(el.id);
      pushHistory(next);
      notify('Artwork added to canvas');
    };
    reader.readAsDataURL(file);
  };

  const handleAddText = () => {
    if (!textInput.trim()) return notify('Enter some text first');
    const zone = printZones[view];
    const w = Math.min(zone.width * 0.85, 165);
    const h = 48;
    const el: DesignElement = {
      id: uid(),
      type: 'text',
      text: textInput.trim(),
      font: textFont,
      color: textColor,
      strokeColor,
      strokeWidth,
      letterSpacing,
      bold: true,
      italic: false,
      x: (zone.width - w) / 2,
      y: (zone.height - h) / 2,
      width: w,
      height: h,
      rotation: 0,
      opacity: 1,
      visible: true,
    };
    const next = { ...designs, [view]: [...designs[view], el] };
    setDesigns(next);
    setSelectedId(el.id);
    pushHistory(next);
    notify('Text layer added');
  };

  const handleAddGraphic = (g: (typeof GRAPHICS)[number]) => {
    const zone = printZones[view];
    const sz = Math.min(zone.width * 0.65, 110);
    const el: DesignElement = {
      id: uid(),
      type: 'graphic',
      name: g.name,
      svg: g.svg,
      color: graphicColor,
      x: (zone.width - sz) / 2,
      y: (zone.height - sz) / 2,
      width: sz,
      height: sz,
      rotation: 0,
      opacity: 1,
      visible: true,
    };
    const next = { ...designs, [view]: [...designs[view], el] };
    setDesigns(next);
    setSelectedId(el.id);
    pushHistory(next);
    notify(`Added ${g.name}`);
  };

  const handleByoUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const src = ev.target?.result as string;
      try {
        const img = await loadImage(src, false);
        setByoPhotos((prev) => ({
          ...prev,
          [view]: { img, src, scale: 100, panX: 0, panY: 0 },
        }));
        setByoCorsErr(false);
        notify(`Uploaded garment photo for ${view} side`);
      } catch {
        notify('Could not load image file');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleByoLoadUrl = async () => {
    if (!byoUrlInput.trim()) return notify('Paste a direct image URL first');
    setByoCorsErr(false);
    try {
      const img = await loadImage(byoUrlInput.trim(), true);
      setByoPhotos((prev) => ({
        ...prev,
        [view]: { img, src: byoUrlInput.trim(), scale: 100, panX: 0, panY: 0 },
      }));
      notify('Loaded garment photo from URL!');
    } catch {
      setByoCorsErr(true);
      notify('Website blocked URL (CORS) — download & upload instead');
    }
  };

  const selectedItem = designs[view].find((i) => i.id === selectedId) || null;
  const activeZone = printZones[view];
  const blend = getBlendStyle();

  // Pricing
  const basePrice = garmentMode === 'byo' ? 999 : STUDIO_PRODUCTS[product].price;
  const printedSides = (['front', 'back', 'left', 'right'] as ViewSide[]).filter((s) =>
    designs[s].some((i) => i.visible)
  );
  const extraSides = Math.max(0, printedSides.length - 1);
  const extraSidesCost = extraSides * 199;
  const methodCost = PRINT_METHODS[printMethod].price;
  const unitBefore = basePrice + extraSidesCost + methodCost;
  const discountPct = qty >= 50 ? 30 : qty >= 25 ? 20 : qty >= 10 ? 10 : 0;
  const subtotal = unitBefore * qty;
  const discountAmt = Math.round(subtotal * (discountPct / 100));
  const totalPrice = subtotal - discountAmt;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[110] bg-[#12110F] text-[#EFE9DE] flex flex-col font-[family-name:var(--font-sans)]">
      {/* TOP BAR */}
      <header className="h-14 shrink-0 bg-[#161513] border-b border-[#EFE9DE]/10 px-3 sm:px-5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#FF4D1C] text-[#12110F] flex items-center justify-center font-bold text-sm shrink-0">
            C
          </div>
          <div>
            <h1 className="text-sm font-semibold tracking-tight leading-none text-[#EFE9DE]">
              CLOTHICO <span className="text-[#FF4D1C]">PRO STUDIO</span>
            </h1>
            <p className="text-[10px] text-[#8A847A] hidden sm:block">
              Multi-Side · BYO Garment · Print Ready
            </p>
          </div>
        </div>

        <div className="hidden lg:flex items-center gap-1 bg-[#1C1A18] border border-[#EFE9DE]/10 rounded-xl p-1">
          <button
            onClick={() => {
              if (historyIndex > 0) {
                const idx = historyIndex - 1;
                setHistoryIndex(idx);
                setDesigns(JSON.parse(JSON.stringify(history[idx])));
                setSelectedId(null);
              }
            }}
            disabled={historyIndex <= 0}
            className="p-1.5 rounded-lg text-[#AAA398] hover:text-[#EFE9DE] disabled:opacity-30 cursor-pointer"
            title="Undo"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              if (historyIndex < history.length - 1) {
                const idx = historyIndex + 1;
                setHistoryIndex(idx);
                setDesigns(JSON.parse(JSON.stringify(history[idx])));
                setSelectedId(null);
              }
            }}
            disabled={historyIndex >= history.length - 1}
            className="p-1.5 rounded-lg text-[#AAA398] hover:text-[#EFE9DE] disabled:opacity-30 cursor-pointer"
            title="Redo"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <div className="w-px h-4 bg-[#EFE9DE]/10 mx-1" />
          <button
            onClick={() => setShowSafeZone((s) => !s)}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer ${
              showSafeZone ? 'bg-[#FF4D1C]/15 text-[#FF4D1C]' : 'text-[#AAA398] hover:text-[#EFE9DE]'
            }`}
          >
            Safe Zone
          </button>
          <button
            onClick={() => {
              setAdjustingZone((a) => !a);
              setSelectedId(null);
            }}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer flex items-center gap-1 ${
              adjustingZone ? 'bg-[#FF4D1C] text-[#12110F]' : 'text-[#AAA398] hover:text-[#EFE9DE]'
            }`}
          >
            <Maximize2 className="w-3 h-3" />
            Adjust Area
          </button>
          <button
            onClick={() => {
              if (!selectedItem) return notify('Select an element first');
              const next = {
                ...designs,
                [view]: designs[view].map((i) =>
                  i.id === selectedItem.id
                    ? { ...i, x: (activeZone.width - i.width) / 2, y: (activeZone.height - i.height) / 2 }
                    : i
                ),
              };
              setDesigns(next);
              pushHistory(next);
            }}
            className="px-2.5 py-1 rounded-lg text-xs font-medium text-[#AAA398] hover:text-[#EFE9DE] cursor-pointer flex items-center gap-1"
          >
            <AlignCenter className="w-3 h-3" />
            Center
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={async () => {
              setPreviewFront(await renderCompositeMockup('front', 1.5));
              setPreviewBack(await renderCompositeMockup('back', 1.5));
              setPreviewOpen(true);
            }}
            className="h-9 px-2.5 rounded-lg bg-[#262421] hover:bg-[#2F2C28] border border-[#EFE9DE]/10 text-xs text-[#EFE9DE] flex items-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Preview</span>
          </button>
          <button
            onClick={async () => {
              setOrderThumb(await renderCompositeMockup(view, 1));
              setOrderOpen(true);
            }}
            className="h-9 px-3 rounded-lg bg-[#4CC38A] hover:bg-[#3eb37b] text-[#12110F] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <span className="hidden sm:inline">{garmentMode === 'byo' ? 'Request' : 'Order'}</span>
            <span className="font-[family-name:var(--font-mono)]">{formatINR(totalPrice)}</span>
          </button>
          <button
            onClick={onClose}
            aria-label="Close Pro Studio"
            className="h-9 w-9 rounded-lg bg-[#262421] hover:bg-[#2F2C28] border border-[#EFE9DE]/10 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* 3-PANEL BODY */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* LEFT TOOLS */}
        <aside className="w-full lg:w-76 shrink-0 bg-[#161513] border-b lg:border-b-0 lg:border-r border-[#EFE9DE]/10 flex flex-col order-2 lg:order-1">
          <div className="grid grid-cols-4 gap-1 p-1.5 border-b border-[#EFE9DE]/10 bg-[#12110F]">
            {(
              [
                ['upload', 'Art', Upload],
                ['text', 'Text', Type],
                ['graphics', 'Icons', Star],
                ['layers', 'Layers', Layers],
              ] as const
            ).map(([key, label, Icon]) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`flex flex-col items-center justify-center py-2 rounded-lg text-[11px] font-medium cursor-pointer transition-colors ${
                  activeTab === key
                    ? 'bg-[#FF4D1C] text-[#12110F]'
                    : 'text-[#AAA398] hover:text-[#EFE9DE] hover:bg-[#1C1A18]'
                }`}
              >
                <Icon className="w-4 h-4 mb-0.5" />
                {label}
              </button>
            ))}
          </div>

          <div className="p-4 overflow-y-auto flex-1 space-y-4 max-h-[340px] lg:max-h-none">
            {activeTab === 'upload' && (
              <>
                <label className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-[#EFE9DE]/20 hover:border-[#FF4D1C] rounded-xl bg-[#1C1A18] cursor-pointer transition-colors">
                  <Upload className="w-5 h-5 text-[#FF4D1C] mb-1.5" />
                  <span className="text-xs font-medium text-[#EFE9DE]">Upload PNG, JPG, SVG</span>
                  <span className="text-[10px] text-[#8A847A] mt-0.5">Best: 300 DPI transparent PNG</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      handleUploadArtwork(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>

                {selectedItem?.type === 'image' && selectedItem.src && (
                  <div className="rounded-xl bg-[#1C1A18] border border-[#EFE9DE]/10 p-3 space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#AAA398]">Quality Check</span>
                      <span className="text-[#4CC38A] font-mono">
                        {Math.round(
                          (selectedItem.naturalWidth || 1000) /
                            Math.max(0.5, (selectedItem.width / activeZone.width) * activeZone.physicalInches)
                        )}{' '}
                        DPI
                      </span>
                    </div>
                    <button
                      onClick={async () => {
                        const img = await loadImage(selectedItem.src!, false);
                        const cleaned = removeWhiteBg(img, 236);
                        const next = {
                          ...designs,
                          [view]: designs[view].map((i) =>
                            i.id === selectedItem.id ? { ...i, src: cleaned } : i
                          ),
                        };
                        setDesigns(next);
                        pushHistory(next);
                        notify('White background removed!');
                      }}
                      className="w-full py-2 rounded-lg bg-[#262421] hover:bg-[#2F2C28] border border-[#EFE9DE]/10 text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Wand2 className="w-3.5 h-3.5 text-[#FF4D1C]" />
                      Remove White Background
                    </button>
                  </div>
                )}

                <div className="rounded-xl bg-[#1C1A18] border border-[#EFE9DE]/10 p-3 space-y-2">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#AAA398]">Fabric Fold Blending</span>
                    <span className="font-mono text-[#FF4D1C]">{fabricBlend}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={fabricBlend}
                    onChange={(e) => setFabricBlend(parseInt(e.target.value, 10))}
                    className="w-full accent-[#FF4D1C]"
                  />
                </div>
              </>
            )}

            {activeTab === 'text' && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={textInput}
                    onChange={(e) => {
                      setTextInput(e.target.value);
                      if (selectedItem?.type === 'text') {
                        setDesigns((p) => ({
                          ...p,
                          [view]: p[view].map((i) =>
                            i.id === selectedItem.id ? { ...i, text: e.target.value } : i
                          ),
                        }));
                      }
                    }}
                    placeholder="CLOTHICO or जम्मू"
                    className="flex-1 h-9 px-3 rounded-lg bg-[#1C1A18] border border-[#EFE9DE]/12 text-xs text-[#EFE9DE] outline-none focus:border-[#FF4D1C]"
                  />
                  <button
                    onClick={handleAddText}
                    className="h-9 px-3 rounded-lg bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] text-xs font-semibold cursor-pointer"
                  >
                    + Add
                  </button>
                </div>

                <select
                  value={textFont}
                  onChange={(e) => setTextFont(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg bg-[#1C1A18] border border-[#EFE9DE]/12 text-xs text-[#EFE9DE]"
                >
                  <option value="'Noto Sans Devanagari', sans-serif">Noto Sans Devanagari (Hindi)</option>
                  <option value="'Inter', sans-serif">Inter (Modern)</option>
                  <option value="'Playfair Display', serif">Playfair Display (Serif)</option>
                  <option value="'Montserrat', sans-serif">Montserrat (Streetwear)</option>
                </select>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <label className="bg-[#1C1A18] border border-[#EFE9DE]/10 rounded-lg p-2 flex items-center gap-2">
                    <input type="color" value={textColor} onChange={(e) => setTextColor(e.target.value)} className="w-6 h-6 bg-transparent border-0" />
                    <span className="text-[#AAA398]">Fill</span>
                  </label>
                  <label className="bg-[#1C1A18] border border-[#EFE9DE]/10 rounded-lg p-2 flex items-center gap-2">
                    <input type="color" value={strokeColor} onChange={(e) => setStrokeColor(e.target.value)} className="w-6 h-6 bg-transparent border-0" />
                    <span className="text-[#AAA398]">Outline</span>
                  </label>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] text-[#AAA398] mb-1">
                    <span>Outline Width</span>
                    <span>{strokeWidth}px</span>
                  </div>
                  <input type="range" min={0} max={6} step={0.5} value={strokeWidth} onChange={(e) => setStrokeWidth(parseFloat(e.target.value))} className="w-full accent-[#FF4D1C]" />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] text-[#AAA398] mb-1">
                    <span>Letter Spacing</span>
                    <span>{letterSpacing}px</span>
                  </div>
                  <input type="range" min={-2} max={12} step={1} value={letterSpacing} onChange={(e) => setLetterSpacing(parseInt(e.target.value, 10))} className="w-full accent-[#FF4D1C]" />
                </div>
              </div>
            )}

            {activeTab === 'graphics' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#AAA398]">Streetwear Vectors</span>
                  <input type="color" value={graphicColor} onChange={(e) => setGraphicColor(e.target.value)} className="w-6 h-6 bg-transparent border border-[#EFE9DE]/20 rounded" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {GRAPHICS.map((g) => (
                    <button
                      key={g.id}
                      onClick={() => handleAddGraphic(g)}
                      className="p-3 rounded-xl bg-[#1C1A18] hover:border-[#FF4D1C] border border-[#EFE9DE]/10 flex flex-col items-center gap-1.5 cursor-pointer"
                    >
                      <div className="w-10 h-10 text-[#EFE9DE]" dangerouslySetInnerHTML={{ __html: g.svg }} />
                      <span className="text-[10px] text-[#AAA398]">{g.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'layers' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#AAA398] capitalize">{view} Layers ({designs[view].length})</span>
                  <button
                    onClick={() => {
                      const next = { ...designs, [view]: [] };
                      setDesigns(next);
                      setSelectedId(null);
                      pushHistory(next);
                    }}
                    className="text-[#FF4D1C] hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
                {designs[view].length === 0 ? (
                  <p className="text-center py-8 text-xs text-[#8A847A] border border-dashed border-[#EFE9DE]/10 rounded-xl">
                    No layers on this side yet.
                  </p>
                ) : (
                  [...designs[view]].reverse().map((item) => (
                    <div
                      key={item.id}
                      onClick={() => setSelectedId(item.id)}
                      className={`flex items-center justify-between p-2 rounded-lg border text-xs cursor-pointer ${
                        selectedId === item.id
                          ? 'border-[#FF4D1C] bg-[#262421]'
                          : 'border-[#EFE9DE]/10 bg-[#1C1A18]'
                      }`}
                    >
                      <span className="truncate pr-2">{item.type === 'text' ? `"${item.text}"` : item.name || 'Artwork'}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const next = {
                            ...designs,
                            [view]: designs[view].filter((i) => i.id !== item.id),
                          };
                          setDesigns(next);
                          if (selectedId === item.id) setSelectedId(null);
                          pushHistory(next);
                        }}
                        className="text-[#8A847A] hover:text-[#FF4D1C] p-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </aside>

        {/* CENTER CANVAS */}
        <section className="flex-1 relative flex flex-col items-center justify-between p-3 bg-[radial-gradient(rgba(239,233,222,0.06)_1px,transparent_1px)] [background-size:20px_20px] bg-[#12110F] order-1 lg:order-2 min-h-[460px] overflow-hidden">
          <div className="w-full max-w-2xl flex flex-wrap items-center justify-between gap-2 z-20">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#161513] border border-[#EFE9DE]/10">
              {(['front', 'back', 'left', 'right'] as ViewSide[]).map((side) => (
                <button
                  key={side}
                  onClick={() => {
                    setView(side);
                    setSelectedId(null);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium capitalize flex items-center gap-1.5 cursor-pointer ${
                    view === side ? 'bg-[#FF4D1C] text-[#12110F]' : 'text-[#AAA398] hover:text-[#EFE9DE]'
                  }`}
                >
                  {side}
                  {designs[side].some((i) => i.visible) && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#4CC38A]" />
                  )}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setGarmentMode('byo')}
                className="h-8 px-2.5 rounded-lg bg-[#262421] hover:bg-[#2F2C28] border border-[#EFE9DE]/15 text-[#EFE9DE] text-[11px] font-medium cursor-pointer"
              >
                Own Garment
              </button>
            </div>
          </div>

          <div
            ref={viewportRef}
            onPointerDown={(e) => {
              if (e.target === viewportRef.current) setSelectedId(null);
            }}
            className="flex-1 w-full flex items-center justify-center overflow-hidden my-2"
          >
            <div
              className="relative shrink-0 select-none"
              style={{
                width: 500,
                height: 580,
                transform: `scale(${stageScale})`,
                transformOrigin: 'center center',
              }}
            >
              <canvas
                ref={canvasRef}
                width={1000}
                height={1160}
                className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-[0_24px_35px_rgba(0,0,0,0.65)]"
              />

              <div
                ref={printZoneRef}
                onPointerDown={(e) => {
                  if (!adjustingZone) return;
                  e.stopPropagation();
                  dragRef.current = {
                    mode: 'zone-drag',
                    startX: e.clientX,
                    startY: e.clientY,
                    origX: activeZone.left,
                    origY: activeZone.top,
                    origW: activeZone.width,
                    origH: activeZone.height,
                    moved: false,
                  };
                }}
                style={{
                  left: activeZone.left,
                  top: activeZone.top,
                  width: activeZone.width,
                  height: activeZone.height,
                }}
                className={`absolute rounded-md ${
                  adjustingZone
                    ? 'border-2 border-dashed border-[#FF4D1C] bg-[#FF4D1C]/10 cursor-move'
                    : showSafeZone
                      ? 'border border-dashed border-[#EFE9DE]/35'
                      : ''
                }`}
              >
                {(showSafeZone || adjustingZone) && (
                  <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[9px] font-mono uppercase tracking-wider text-[#AAA398] whitespace-nowrap pointer-events-none">
                    {adjustingZone ? 'Drag / Resize Print Area' : 'Safe Print Zone'}
                  </span>
                )}

                {adjustingZone && (
                  <div
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      dragRef.current = {
                        mode: 'zone-resize',
                        startX: e.clientX,
                        startY: e.clientY,
                        origX: activeZone.left,
                        origY: activeZone.top,
                        origW: activeZone.width,
                        origH: activeZone.height,
                        moved: false,
                      };
                    }}
                    className="absolute -right-2 -bottom-2 w-4 h-4 bg-[#FF4D1C] border-2 border-[#EFE9DE] rounded cursor-nwse-resize z-30"
                  />
                )}

                {designs[view].map((item) => {
                  if (!item.visible) return null;
                  const isSel = item.id === selectedId && !adjustingZone;
                  return (
                    <div
                      key={item.id}
                      onPointerDown={(e) => {
                        if (adjustingZone) return;
                        e.stopPropagation();
                        setSelectedId(item.id);
                        dragRef.current = {
                          mode: 'drag',
                          id: item.id,
                          startX: e.clientX,
                          startY: e.clientY,
                          origX: item.x,
                          origY: item.y,
                          origW: item.width,
                          origH: item.height,
                          moved: false,
                        };
                      }}
                      style={{
                        left: item.x,
                        top: item.y,
                        width: item.width,
                        height: item.height,
                        transform: `rotate(${item.rotation}deg)`,
                        opacity: Math.max(0.1, item.opacity * blend.opacityFactor),
                        mixBlendMode: blend.mixBlendMode,
                        filter: PRINT_METHODS[printMethod].filter || undefined,
                      }}
                      className={`absolute touch-none cursor-move select-none ${
                        isSel ? 'outline outline-[1.5px] outline-[#FF4D1C] outline-offset-2' : ''
                      }`}
                    >
                      {item.type === 'image' && item.src && (
                        <img src={item.src} alt="" draggable={false} className="w-full h-full object-contain pointer-events-none" />
                      )}
                      {item.type === 'graphic' && item.svg && (
                        <div className="w-full h-full pointer-events-none" style={{ color: item.color }} dangerouslySetInnerHTML={{ __html: item.svg }} />
                      )}
                      {item.type === 'text' && (
                        <div
                          className="w-full h-full flex items-center justify-center text-center leading-tight pointer-events-none break-words px-1"
                          style={{
                            fontFamily: item.font,
                            color: item.color,
                            fontWeight: item.bold ? 800 : 500,
                            fontStyle: item.italic ? 'italic' : 'normal',
                            letterSpacing: `${item.letterSpacing || 0}px`,
                            fontSize: Math.max(12, Math.round(item.height * 0.58)),
                            WebkitTextStroke:
                              item.strokeWidth && item.strokeWidth > 0
                                ? `${item.strokeWidth}px ${item.strokeColor}`
                                : undefined,
                          }}
                        >
                          {item.text}
                        </div>
                      )}

                      {isSel && (
                        <>
                          {(['nw', 'ne', 'sw', 'se'] as const).map((corner) => (
                            <div
                              key={corner}
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                dragRef.current = {
                                  mode: 'resize',
                                  corner,
                                  id: item.id,
                                  startX: e.clientX,
                                  startY: e.clientY,
                                  origX: item.x,
                                  origY: item.y,
                                  origW: item.width,
                                  origH: item.height,
                                  moved: false,
                                };
                              }}
                              className={`absolute w-3.5 h-3.5 bg-[#EFE9DE] border-2 border-[#FF4D1C] rounded-full cursor-nwse-resize z-30 ${
                                corner === 'nw'
                                  ? '-top-2 -left-2'
                                  : corner === 'ne'
                                    ? '-top-2 -right-2'
                                    : corner === 'sw'
                                      ? '-bottom-2 -left-2'
                                      : '-bottom-2 -right-2'
                              }`}
                            />
                          ))}

                          <div
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              const rect = printZoneRef.current?.getBoundingClientRect();
                              dragRef.current = {
                                mode: 'rotate',
                                id: item.id,
                                startX: e.clientX,
                                startY: e.clientY,
                                origX: item.x,
                                origY: item.y,
                                origW: item.width,
                                origH: item.height,
                                centerX: rect ? rect.left + (item.x + item.width / 2) * stageScale : 0,
                                centerY: rect ? rect.top + (item.y + item.height / 2) * stageScale : 0,
                                moved: false,
                              };
                            }}
                            className="absolute -top-8 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-[#FF4D1C] border-2 border-[#EFE9DE] cursor-grab z-30"
                            title="Rotate"
                          />

                          <div className="absolute -bottom-9 left-1/2 -translate-x-1/2 flex gap-1 bg-[#161513] border border-[#EFE9DE]/15 rounded-full px-1.5 py-0.5 z-30">
                            <button
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                const copy = { ...item, id: uid(), x: item.x + 12, y: item.y + 12 };
                                const next = { ...designs, [view]: [...designs[view], copy] };
                                setDesigns(next);
                                setSelectedId(copy.id);
                                pushHistory(next);
                              }}
                              className="p-1 text-[#EFE9DE] hover:text-[#FF4D1C] cursor-pointer"
                              title="Duplicate"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                            <button
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                const next = {
                                  ...designs,
                                  [view]: designs[view].filter((i) => i.id !== item.id),
                                };
                                setDesigns(next);
                                setSelectedId(null);
                                pushHistory(next);
                              }}
                              className="p-1 text-[#AAA398] hover:text-[#FF4D1C] cursor-pointer"
                              title="Delete"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="w-full max-w-2xl flex items-center justify-between text-[11px] text-[#8A847A] z-20">
            <span className="font-[family-name:var(--font-mono)]">
              Drag, resize or rotate elements · {activeZone.width}×{activeZone.height}px zone
            </span>
            <button
              onClick={async () => {
                const dataUrl = await renderCompositeMockup(view, 2);
                const a = document.createElement('a');
                a.download = `clothico-mockup-${product}-${view}.png`;
                a.href = dataUrl;
                a.click();
                notify('Mockup PNG downloaded!');
              }}
              className="px-3 py-1.5 rounded-lg bg-[#1C1A18] hover:bg-[#262421] border border-[#EFE9DE]/10 text-[#EFE9DE] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#FF4D1C]" />
              Download Mockup
            </button>
          </div>
        </section>

        {/* RIGHT INSPECTOR */}
        <aside className="w-full lg:w-80 shrink-0 bg-[#161513] border-t lg:border-t-0 lg:border-l border-[#EFE9DE]/10 p-4 overflow-y-auto order-3 space-y-4 max-h-[380px] lg:max-h-none">
          {/* Source Switcher */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#12110F] border border-[#EFE9DE]/10">
            <button
              onClick={() => setGarmentMode('builtin')}
              className={`py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                garmentMode === 'builtin' ? 'bg-[#FF4D1C] text-[#12110F]' : 'text-[#AAA398]'
              }`}
            >
              Studio Blanks
            </button>
            <button
              onClick={() => setGarmentMode('byo')}
              className={`py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                garmentMode === 'byo' ? 'bg-[#EFE9DE] text-[#12110F]' : 'text-[#AAA398]'
              }`}
            >
              Own Garment
            </button>
          </div>

          {garmentMode === 'builtin' ? (
            <>
              <div className="space-y-2">
                {(Object.keys(STUDIO_PRODUCTS) as GarmentKey[]).map((k) => (
                  <button
                    key={k}
                    onClick={() => setProduct(k)}
                    className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between cursor-pointer ${
                      product === k
                        ? 'border-[#FF4D1C] bg-[#262421]'
                        : 'border-[#EFE9DE]/10 bg-[#1C1A18]'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#EFE9DE]">{STUDIO_PRODUCTS[k].name}</p>
                      <p className="text-[10px] text-[#8A847A]">{STUDIO_PRODUCTS[k].gsm}</p>
                    </div>
                    <span className="font-[family-name:var(--font-mono)] text-xs text-[#FF4D1C]">
                      ₹{STUDIO_PRODUCTS[k].price}
                    </span>
                  </button>
                ))}
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-2">
                  <span className="text-[#AAA398]">Fabric Color</span>
                  <span className="font-mono text-[#EFE9DE]">{colorName}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {STUDIO_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      onClick={() => {
                        setColor(c.hex);
                        setColorName(c.name);
                      }}
                      title={c.name}
                      style={{ backgroundColor: c.hex }}
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                        color === c.hex ? 'border-[#FF4D1C] ring-2 ring-[#FF4D1C]/40' : 'border-[#EFE9DE]/25'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <label className="flex flex-col items-center justify-center h-24 rounded-xl border-2 border-dashed border-[#FF4D1C]/50 bg-[#1C1A18] cursor-pointer">
                <Upload className="w-4 h-4 text-[#FF4D1C] mb-1" />
                <span className="text-xs text-[#EFE9DE]">Upload {view} garment photo</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    handleByoUpload(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>

              <div className="flex gap-1.5">
                <input
                  type="url"
                  value={byoUrlInput}
                  onChange={(e) => setByoUrlInput(e.target.value)}
                  placeholder="https://.../hoodie.jpg"
                  className="flex-1 h-8 px-2.5 rounded-lg bg-[#1C1A18] border border-[#EFE9DE]/12 text-xs text-[#EFE9DE] outline-none"
                />
                <button
                  onClick={handleByoLoadUrl}
                  className="h-8 px-3 rounded-lg bg-[#FF4D1C] text-[#12110F] text-xs font-semibold cursor-pointer"
                >
                  Load
                </button>
              </div>
              {byoCorsErr && (
                <p className="text-[10px] text-[#FF4D1C]">
                  Site blocked direct URL. Download the image and use Upload above.
                </p>
              )}

              {byoPhotos[view] && (
                <div className="rounded-xl bg-[#1C1A18] border border-[#EFE9DE]/10 p-3 space-y-2 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-[#AAA398]">Photo Scale</span>
                    <button
                      onClick={() => setByoPhotos((p) => ({ ...p, [view]: null }))}
                      className="text-[#FF4D1C] cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={200}
                    value={byoPhotos[view]!.scale}
                    onChange={(e) =>
                      setByoPhotos((p) => ({
                        ...p,
                        [view]: { ...p[view]!, scale: parseInt(e.target.value, 10) },
                      }))
                    }
                    className="w-full accent-[#FF4D1C]"
                  />
                  <button
                    onClick={async () => {
                      const cur = byoPhotos[view];
                      if (!cur) return;
                      try {
                        const cleaned = removeWhiteBg(cur.img, 238);
                        const img = await loadImage(cleaned, false);
                        setByoPhotos((p) => ({ ...p, [view]: { ...cur, img, src: cleaned } }));
                        notify('White background cleaned!');
                      } catch {
                        notify('Upload from device to clean white background');
                      }
                    }}
                    className="w-full py-1.5 rounded-lg bg-[#262421] border border-[#EFE9DE]/10 text-[#EFE9DE] cursor-pointer"
                  >
                    Clean White BG
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Print Finish */}
          <div>
            <p className="text-[11px] text-[#AAA398] mb-2">Print Finish</p>
            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(PRINT_METHODS) as PrintMethodKey[]).map((k) => (
                <button
                  key={k}
                  onClick={() => setPrintMethod(k)}
                  className={`p-2 rounded-lg border text-left cursor-pointer ${
                    k === 'embroidery' ? 'col-span-2 flex justify-between items-center' : ''
                  } ${
                    printMethod === k
                      ? 'border-[#FF4D1C] bg-[#262421]'
                      : 'border-[#EFE9DE]/10 bg-[#1C1A18]'
                  }`}
                >
                  <span className="text-[11px] font-medium text-[#EFE9DE] block">{PRINT_METHODS[k].name}</span>
                  <span className="text-[10px] text-[#8A847A]">
                    {PRINT_METHODS[k].price === 0 ? 'Included' : `+₹${PRINT_METHODS[k].price}`}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Size & Qty */}
          <div className="space-y-2">
            <div className="flex gap-1">
              {['S', 'M', 'L', 'XL', 'XXL'].map((sz) => (
                <button
                  key={sz}
                  onClick={() => setSize(sz)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-mono cursor-pointer ${
                    size === sz ? 'bg-[#EFE9DE] text-[#12110F] font-semibold' : 'bg-[#1C1A18] text-[#AAA398]'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between bg-[#1C1A18] border border-[#EFE9DE]/10 rounded-lg p-2">
              <span className="text-xs text-[#AAA398] pl-1">Qty</span>
              <div className="flex items-center gap-2">
                <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="w-7 h-7 rounded bg-[#262421] cursor-pointer">-</button>
                <span className="w-8 text-center font-mono text-xs">{qty}</span>
                <button onClick={() => setQty((q) => Math.min(500, q + 1))} className="w-7 h-7 rounded bg-[#262421] cursor-pointer">+</button>
              </div>
            </div>
          </div>

          {/* Price Box */}
          <div className="rounded-xl bg-[#1C1A18] border border-[#EFE9DE]/10 p-3 space-y-1.5 text-xs">
            <div className="flex justify-between text-[#AAA398]">
              <span>{garmentMode === 'byo' ? 'Est. Blank' : 'Base'}</span>
              <span>{formatINR(basePrice)}</span>
            </div>
            <div className="flex justify-between text-[#AAA398]">
              <span>Extra Sides ({extraSides})</span>
              <span>{formatINR(extraSidesCost)}</span>
            </div>
            <div className="flex justify-between text-[#AAA398]">
              <span>Finish</span>
              <span>{formatINR(methodCost)}</span>
            </div>
            {discountPct > 0 && (
              <div className="flex justify-between text-[#4CC38A]">
                <span>Bulk ({discountPct}%)</span>
                <span>-{formatINR(discountAmt)}</span>
              </div>
            )}
            <div className="border-t border-[#EFE9DE]/10 pt-2 flex justify-between items-baseline font-semibold">
              <span>Total</span>
              <span className="text-base text-[#FF4D1C] font-mono">{formatINR(totalPrice)}</span>
            </div>
            <button
              onClick={async () => {
                setOrderThumb(await renderCompositeMockup(view, 1));
                setOrderOpen(true);
              }}
              className="w-full mt-2 py-2.5 rounded-lg bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] font-semibold text-xs cursor-pointer"
            >
              {garmentMode === 'byo' ? 'Request Custom Sourcing' : 'Order on WhatsApp'}
            </button>
          </div>
        </aside>
      </div>

      {/* Preview Modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#161513] border border-[#EFE9DE]/15 rounded-2xl max-w-3xl w-full overflow-hidden">
            <div className="px-5 py-3 border-b border-[#EFE9DE]/10 flex justify-between items-center">
              <span className="text-sm font-semibold">Clean Mockup Preview</span>
              <button onClick={() => setPreviewOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#12110F]">
              <img src={previewFront} alt="Front" className="w-full rounded-xl border border-[#EFE9DE]/10" />
              <img src={previewBack} alt="Back" className="w-full rounded-xl border border-[#EFE9DE]/10" />
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp Order Modal */}
      {orderOpen && (
        <div className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#161513] border border-[#EFE9DE]/15 rounded-2xl max-w-md w-full overflow-hidden">
            <div className="px-5 py-3 border-b border-[#EFE9DE]/10 flex justify-between items-center">
              <span className="text-sm font-semibold">Custom Order Inquiry</span>
              <button onClick={() => setOrderOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="flex gap-3 items-center bg-[#1C1A18] p-3 rounded-xl border border-[#EFE9DE]/10">
                <img src={orderThumb} alt="Thumb" className="w-16 h-20 object-contain rounded bg-[#12110F]" />
                <div>
                  <p className="font-semibold text-[#EFE9DE]">
                    {garmentMode === 'byo' ? 'Own Garment (Sourcing)' : `${STUDIO_PRODUCTS[product].name} (${colorName})`}
                  </p>
                  <p className="text-[#AAA398]">{PRINT_METHODS[printMethod].name} · {size} × {qty}</p>
                  <p className="text-[#FF4D1C] font-mono font-semibold mt-0.5">{formatINR(totalPrice)}</p>
                </div>
              </div>
              <input value={custName} onChange={(e) => setCustName(e.target.value)} placeholder="Your Name" className="w-full h-9 px-3 rounded-lg bg-[#1C1A18] border border-[#EFE9DE]/12 outline-none" />
              <input value={custPhone} onChange={(e) => setCustPhone(e.target.value)} placeholder="WhatsApp Number" className="w-full h-9 px-3 rounded-lg bg-[#1C1A18] border border-[#EFE9DE]/12 outline-none" />
              <textarea value={custNotes} onChange={(e) => setCustNotes(e.target.value)} rows={2} placeholder="City / delivery notes..." className="w-full p-3 rounded-lg bg-[#1C1A18] border border-[#EFE9DE]/12 outline-none" />
              <button
                onClick={() => {
                  const msg = [
                    `*CLOTHICO PRO STUDIO ORDER*`,
                    `Name: ${custName || 'Customer'}`,
                    `Phone: ${custPhone || 'Not provided'}`,
                    `Garment: ${garmentMode === 'byo' ? 'Own Garment' : `${STUDIO_PRODUCTS[product].name} (${colorName})`}`,
                    `Finish: ${PRINT_METHODS[printMethod].name}`,
                    `Sides: ${printedSides.join(', ') || 'None'}`,
                    `Size & Qty: ${size} x ${qty}`,
                    `Total: ${formatINR(totalPrice)}`,
                    `Notes: ${custNotes || 'None'}`,
                  ].join('\n');
                  window.open(`https://wa.me/${BRAND_INFO.whatsappNumber}?text=${encodeURIComponent(msg)}`, '_blank');
                  notify('Opening WhatsApp...');
                }}
                className="w-full h-10 rounded-lg bg-[#4CC38A] hover:bg-[#3eb37b] text-[#12110F] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" /> Send on WhatsApp
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[130] px-4 py-2 rounded-full bg-[#1C1A18] border border-[#FF4D1C]/50 text-xs text-[#EFE9DE] shadow-2xl">
          {toast}
        </div>
      )}
    </div>
  );
};
