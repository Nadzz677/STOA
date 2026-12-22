import React, { useEffect, useState } from "react";
import { Check, Download, Share2, Sparkles, X } from "lucide-react";
import type { QuoteDto } from "../types/api";

interface StoaAndroidBridge {
  saveImage: (base64Png: string, fileName: string) => string;
}

declare global {
  interface Window {
    StoaAndroidBridge?: StoaAndroidBridge;
  }
}

interface WallpaperModalProps {
  quote: QuoteDto | null;
  onClose: () => void;
}

const THEMES = [
  {
    id: "parchment",
    label: "Parchment",
    bg: "#FAF7F2",
    text: "#231F1B",
    accent: "#8E5320",
    frame: "#DFD5C3",
    grain: "rgba(35, 31, 27, 0.03)",
  },
  {
    id: "obsidian",
    label: "Obsidian",
    bg: "#1E1A17",
    text: "#FAF7F2",
    accent: "#D5A676",
    frame: "#3C332B",
    grain: "rgba(255, 255, 255, 0.03)",
  },
  {
    id: "terracotta",
    label: "Terracotta",
    bg: "#F4E4D5",
    text: "#2B2118",
    accent: "#8E5320",
    frame: "#DEC3AA",
    grain: "rgba(92, 54, 24, 0.035)",
  },
] as const;

const ASPECTS = [
  {
    id: "lockscreen",
    label: "Lock Screen (9:16)",
    width: 1080,
    height: 1920,
    previewClass: "aspect-[9/14]",
  },
  {
    id: "editorial",
    label: "Editorial Post (4:5)",
    width: 1080,
    height: 1350,
    previewClass: "aspect-[4/5]",
  },
] as const;

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

async function waitForFontsWithTimeout(timeoutMs = 1500): Promise<void> {
  if (!document.fonts?.ready) return;
  await Promise.race([
    document.fonts.ready.catch(() => undefined),
    new Promise<void>((resolve) => window.setTimeout(resolve, timeoutMs)),
  ]);
}

function buildSafeFileName(quote: QuoteDto, aspectId: string): string {
  const safeSlug =
    quote.philosopherSlug
      .replace(/[^a-z0-9-]/gi, "-")
      .toLowerCase()
      .slice(0, 48) || "quote";
  return `stoa-${safeSlug}-${quote.id}-${aspectId}.png`;
}

async function renderWallpaperCanvas(
  quote: QuoteDto,
  theme: (typeof THEMES)[number],
  aspect: (typeof ASPECTS)[number]
): Promise<HTMLCanvasElement> {
  await waitForFontsWithTimeout();

  const canvas = document.createElement("canvas");
  canvas.width = aspect.width;
  canvas.height = aspect.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas rendering unavailable on this device.");
  }

  // Base background
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle paper grain speckles
  ctx.fillStyle = theme.grain;
  for (let i = 0; i < 4200; i += 1) {
    const gx = (i * 7919) % canvas.width;
    const gy = (i * 104729) % canvas.height;
    ctx.fillRect(gx, gy, 2, 2);
  }

  // Outer and inner classical hairline borders
  const pad = 54;
  ctx.strokeStyle = theme.frame;
  ctx.lineWidth = 2;
  ctx.strokeRect(pad, pad, canvas.width - pad * 2, canvas.height - pad * 2);
  ctx.strokeRect(
    pad + 14,
    pad + 14,
    canvas.width - (pad + 14) * 2,
    canvas.height - (pad + 14) * 2
  );

  // Header emblem + STOA • Virtue
  const topY = aspect.id === "lockscreen" ? 260 : 170;
  ctx.fillStyle = theme.accent;
  ctx.textAlign = "center";
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    `STOA  •  ${quote.virtueGreek.toUpperCase()}`,
    canvas.width / 2,
    topY
  );

  // Minimalist Doric divider
  ctx.strokeStyle = theme.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2 - 48, topY + 34);
  ctx.lineTo(canvas.width / 2 + 48, topY + 34);
  ctx.stroke();

  // Auto-fit quote font size so long quotes never collide with header/footer
  const footerY = aspect.id === "lockscreen" ? canvas.height - 290 : canvas.height - 190;
  const maxBodyHeight = footerY - topY - 190;
  let quoteFontSize = quote.body.length > 110 ? 52 : 60;
  let lineHeight = Math.round(quoteFontSize * 1.42);
  let lines: string[] = [];

  while (quoteFontSize >= 32) {
    ctx.font = `400 ${quoteFontSize}px "Newsreader", Georgia, serif`;
    lines = wrapCanvasLines(ctx, `“${quote.body}”`, canvas.width - 230);
    lineHeight = Math.round(quoteFontSize * 1.42);
    if (lines.length * lineHeight <= maxBodyHeight) {
      break;
    }
    quoteFontSize -= 4;
  }

  ctx.fillStyle = theme.text;
  const totalTextHeight = lines.length * lineHeight;
  const startY = canvas.height / 2 - totalTextHeight / 2 + lineHeight * 0.35;

  lines.forEach((line, idx) => {
    ctx.fillText(line, canvas.width / 2, startY + idx * lineHeight);
  });

  // Bottom rule, author & wrapped citation
  ctx.strokeStyle = theme.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2 - 36, footerY - 56);
  ctx.lineTo(canvas.width / 2 + 36, footerY - 56);
  ctx.stroke();

  ctx.fillStyle = theme.text;
  ctx.font = '500 34px "Newsreader", Georgia, serif';
  ctx.fillText(quote.philosopherName, canvas.width / 2, footerY);

  ctx.fillStyle = theme.accent;
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  const citationLines = wrapCanvasLines(ctx, quote.citation.toUpperCase(), canvas.width - 220);
  citationLines.slice(0, 2).forEach((line, idx) => {
    ctx.fillText(line, canvas.width / 2, footerY + 42 + idx * 30);
  });

  return canvas;
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error("Failed to encode wallpaper PNG."));
      }
    }, "image/png");
  });
}

function triggerBrowserDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.rel = "noopener";
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export const WallpaperModal: React.FC<WallpaperModalProps> = ({ quote, onClose }) => {
  const [themeIndex, setThemeIndex] = useState(0);
  const [aspectIndex, setAspectIndex] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  useEffect(() => {
    setExportMessage(null);
    setExportError(null);
  }, [quote?.id, themeIndex, aspectIndex]);

  useEffect(() => {
    if (!quote) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [quote, onClose]);

  if (!quote) return null;

  const theme = THEMES[themeIndex];
  const aspect = ASPECTS[aspectIndex];
  const supportsWebShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  const handleSavePng = async () => {
    setExporting(true);
    setExportError(null);
    setExportMessage(null);
    try {
      const canvas = await renderWallpaperCanvas(quote, theme, aspect);
      const fileName = buildSafeFileName(quote, aspect.id);

      // 1. Native Android Tauri WebView bridge -> saves straight to Gallery (Pictures/STOA)
      if (typeof window.StoaAndroidBridge?.saveImage === "function") {
        const dataUrl = canvas.toDataURL("image/png");
        const result = window.StoaAndroidBridge.saveImage(dataUrl, fileName);
        if (result === "OK") {
          setExportMessage("Saved to Gallery (Pictures/STOA)");
          return;
        }
        const detail = result.startsWith("ERROR:") ? result.slice(6) : result;
        throw new Error(detail || "Android gallery save failed");
      }

      // 2. Web / Desktop browser download
      const blob = await canvasToBlob(canvas);
      triggerBrowserDownload(blob, fileName);
      setExportMessage(`Saved ${aspect.width}×${aspect.height} PNG`);
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : "Could not export wallpaper image on this device."
      );
    } finally {
      setExporting(false);
    }
  };

  const handleSharePng = async () => {
    setSharing(true);
    setExportError(null);
    setExportMessage(null);
    try {
      const canvas = await renderWallpaperCanvas(quote, theme, aspect);
      const fileName = buildSafeFileName(quote, aspect.id);
      const blob = await canvasToBlob(canvas);
      const file = new File([blob], fileName, { type: "image/png" });

      if (
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: `STOA — ${quote.philosopherName}`,
        });
        setExportMessage(`Shared ${aspect.width}×${aspect.height} PNG`);
      } else {
        triggerBrowserDownload(blob, fileName);
        setExportMessage(`Saved ${aspect.width}×${aspect.height} PNG`);
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
      setExportError(
        err instanceof Error ? err.message : "Could not share wallpaper on this device."
      );
    } finally {
      setSharing(false);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[92vh] w-full max-w-sm overflow-y-auto overscroll-contain rounded-3xl border border-stone-border bg-parchment p-5 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.12em] text-bronze uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            High-Res Wallpaper Craft
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wallpaper exporter"
            className="rounded-full border border-stone-border bg-surface p-1.5 text-ink-secondary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Aspect ratio selector */}
        <div className="mb-3 flex gap-2">
          {ASPECTS.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setAspectIndex(idx)}
              className={`flex-1 rounded-xl border py-1.5 text-[11px] font-semibold transition ${
                idx === aspectIndex
                  ? "border-bronze bg-terracotta-wash text-bronze"
                  : "border-stone-border bg-surface text-ink-secondary"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div
          className={`mx-auto flex w-full max-w-[260px] flex-col justify-between rounded-2xl border p-6 text-center shadow-inner transition-colors ${aspect.previewClass}`}
          style={{
            backgroundColor: theme.bg,
            color: theme.text,
            borderColor: theme.frame,
          }}
        >
          <div
            className="text-[10px] font-semibold tracking-[0.2em] uppercase"
            style={{ color: theme.accent }}
          >
            STOA • {quote.virtueGreek}
          </div>
          <p className="font-serif text-lg leading-relaxed">“{quote.body}”</p>
          <div>
            <div className="font-serif text-sm font-medium">{quote.philosopherName}</div>
            <div
              className="mt-0.5 text-[10px] tracking-[0.14em] uppercase"
              style={{ color: theme.accent }}
            >
              {quote.citation}
            </div>
          </div>
        </div>

        <div className="mt-4 flex gap-2">
          {THEMES.map((t, idx) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setThemeIndex(idx)}
              className={`flex-1 rounded-xl border py-2 text-xs font-semibold transition ${
                idx === themeIndex
                  ? "border-ink bg-ink text-surface"
                  : "border-stone-border bg-surface text-ink-secondary"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {exportError && (
          <div className="mt-3 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800">
            {exportError}
          </div>
        )}

        {exportMessage && (
          <div className="mt-3 flex items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
            <Check className="h-3.5 w-3.5" />
            {exportMessage}
          </div>
        )}

        <div className="mt-3 flex gap-2">
          <button
            type="button"
            disabled={exporting || sharing}
            onClick={handleSavePng}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-bronze py-3 text-sm font-semibold text-surface transition hover:bg-bronze-hover disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            {exporting ? "Saving PNG..." : `Export ${aspect.width}×${aspect.height}`}
          </button>

          {supportsWebShare && (
            <button
              type="button"
              disabled={exporting || sharing}
              onClick={handleSharePng}
              aria-label="Share wallpaper PNG"
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-stone-border bg-surface px-3.5 py-3 text-xs font-semibold text-ink transition hover:border-bronze disabled:opacity-60"
            >
              <Share2 className="h-4 w-4 text-bronze" />
              {sharing ? "..." : "Share"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
