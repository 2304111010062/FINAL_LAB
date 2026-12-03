"use client";

import React, { useRef, useEffect, useState, useCallback } from "react";
import {
  Bold,
  Italic,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  ImagePlus,
  Link2,
  X,
} from "lucide-react";

interface RichTextEditorProps {
  initialContent: string;
  initialFontFamily?: string;
  onChange: (htmlContent: string, fontFamily: string) => void;
  placeholder?: string;
}

interface ImageOverlay {
  key: number;
  el: HTMLImageElement;
  top: number;
  left: number;
}

const IMAGE_EXT_REGEX = /\.(png|jpe?g|gif|webp|svg|bmp|ico|avif|tiff?|jfif|heic|heif)$/i;
const MAX_DIRECT_DATA_URL_BYTES = 350 * 1024; // 350 KB
const MAX_RAW_FALLBACK_BYTES = 3 * 1024 * 1024; // 3 MB
const MAX_RASTER_WIDTH = 1400;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
    reader.readAsDataURL(file);
  });
}

async function fileToSafeImageSrc(file: File): Promise<string> {
  const isSvgOrGif =
    file.type === "image/svg+xml" ||
    file.type === "image/gif" ||
    /\.svg$/i.test(file.name) ||
    /\.gif$/i.test(file.name);

  if (isSvgOrGif || file.size <= MAX_DIRECT_DATA_URL_BYTES) {
    if (file.size > MAX_RAW_FALLBACK_BYTES) {
      throw new Error(`Ukuran gambar "${file.name}" melebihi batas 3 MB.`);
    }
    return readFileAsDataUrl(file);
  }

  const dataUrl = await readFileAsDataUrl(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("decode-failed"));
      el.src = dataUrl;
    });

    const scale = img.width > MAX_RASTER_WIDTH ? MAX_RASTER_WIDTH / img.width : 1;
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return dataUrl;

    ctx.drawImage(img, 0, 0, targetW, targetH);

    const hasAlphaFormat = file.type === "image/png" || file.type === "image/webp";
    const outputMime = hasAlphaFormat ? "image/webp" : "image/jpeg";
    const compressed = canvas.toDataURL(outputMime, 0.85);

    if (compressed.length < dataUrl.length) {
      return compressed;
    }
    return dataUrl;
  } catch {
    if (file.size > MAX_RAW_FALLBACK_BYTES) {
      throw new Error(`Ukuran gambar "${file.name}" terlalu besar (maks 3 MB).`);
    }
    return dataUrl;
  }
}

export default function RichTextEditor({
  initialContent,
  initialFontFamily = "Arial",
  onChange,
  placeholder = "Ketik isi soal...",
}: RichTextEditorProps) {
  const scrollWrapRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const [selectedFont, setSelectedFont] = useState<string>(initialFontFamily);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [showUrlBox, setShowUrlBox] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [imageError, setImageError] = useState<string | null>(null);
  const [imageOverlays, setImageOverlays] = useState<ImageOverlay[]>([]);
  const isUpdatingFromProps = useRef(false);

  const syncImageOverlays = useCallback(() => {
    const editor = editorRef.current;
    const wrap = scrollWrapRef.current;
    if (!editor || !wrap) return;

    const wrapRect = wrap.getBoundingClientRect();
    const imgs = Array.from(editor.querySelectorAll("img"));
    const next: ImageOverlay[] = [];

    imgs.forEach((img, idx) => {
      const rect = img.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;
      const top = Math.max(4, rect.top - wrapRect.top + wrap.scrollTop + 6);
      const left = Math.max(4, rect.right - wrapRect.left + wrap.scrollLeft - 28);
      next.push({ key: idx, el: img, top, left });
    });

    setImageOverlays(next);
  }, []);

  useEffect(() => {
    if (editorRef.current && initialContent !== editorRef.current.innerHTML) {
      isUpdatingFromProps.current = true;
      editorRef.current.innerHTML = initialContent || "";
      isUpdatingFromProps.current = false;
    }
    const raf = requestAnimationFrame(syncImageOverlays);
    return () => cancelAnimationFrame(raf);
  }, [initialContent, syncImageOverlays]);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;

    const mutationObserver = new MutationObserver(() => {
      requestAnimationFrame(syncImageOverlays);
    });
    mutationObserver.observe(editor, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["src", "style", "width", "height"],
    });

    const resizeObserver = new ResizeObserver(() => {
      syncImageOverlays();
    });
    resizeObserver.observe(editor);

    const onImageLoad = () => syncImageOverlays();
    editor.addEventListener("load", onImageLoad, true);
    window.addEventListener("resize", syncImageOverlays);

    return () => {
      mutationObserver.disconnect();
      resizeObserver.disconnect();
      editor.removeEventListener("load", onImageLoad, true);
      window.removeEventListener("resize", syncImageOverlays);
    };
  }, [syncImageOverlays]);

  const handleInput = useCallback(() => {
    if (isUpdatingFromProps.current || !editorRef.current) return;
    onChange(editorRef.current.innerHTML, "Arial");
    requestAnimationFrame(syncImageOverlays);
  }, [onChange, syncImageOverlays]);

  const handleRemoveImage = (targetImg: HTMLImageElement) => {
    const parent = targetImg.parentElement;
    targetImg.remove();
    if (
      parent &&
      parent !== editorRef.current &&
      (parent.tagName === "P" || parent.tagName === "DIV") &&
      parent.textContent?.trim() === "" &&
      parent.querySelectorAll("img").length === 0
    ) {
      parent.remove();
    }
    handleInput();
    if (editorRef.current) {
      editorRef.current.focus();
    }
  };

  const saveCurrentSelection = () => {
    const sel = window.getSelection();
    if (
      sel &&
      sel.rangeCount > 0 &&
      editorRef.current &&
      editorRef.current.contains(sel.anchorNode)
    ) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
  };

  const insertImageSrc = useCallback(
    (src: string, altText = "Gambar soal") => {
      if (!editorRef.current || !src) return;
      editorRef.current.focus();

      const sel = window.getSelection();
      if (savedRangeRef.current && sel) {
        sel.removeAllRanges();
        sel.addRange(savedRangeRef.current);
      }

      const img = document.createElement("img");
      img.src = src;
      img.alt = altText;

      if (sel && sel.rangeCount > 0 && editorRef.current.contains(sel.anchorNode)) {
        const range = sel.getRangeAt(0);
        range.deleteContents();
        range.insertNode(img);

        const afterPara = document.createElement("p");
        afterPara.appendChild(document.createElement("br"));
        img.insertAdjacentElement("afterend", afterPara);

        const newRange = document.createRange();
        newRange.setStart(afterPara, 0);
        newRange.collapse(true);
        sel.removeAllRanges();
        sel.addRange(newRange);
      } else {
        editorRef.current.appendChild(img);
        const afterPara = document.createElement("p");
        afterPara.appendChild(document.createElement("br"));
        editorRef.current.appendChild(afterPara);
      }

      savedRangeRef.current = null;
      handleInput();
    },
    [handleInput]
  );

  const handleImageFiles = async (files: FileList | File[]) => {
    const list = Array.from(files).filter(
      (f) => f.type.startsWith("image/") || IMAGE_EXT_REGEX.test(f.name)
    );
    if (list.length === 0) {
      setImageError("Pilih file gambar yang valid.");
      return;
    }

    setImageError(null);
    setIsProcessingImage(true);
    try {
      for (const file of list) {
        const src = await fileToSafeImageSrc(file);
        insertImageSrc(src, file.name || "Gambar soal");
      }
    } catch (err: any) {
      setImageError(err.message || "Gagal memproses gambar.");
    } finally {
      setIsProcessingImage(false);
    }
  };

  const executeCommand = (command: string, value: string | undefined = undefined) => {
    document.execCommand(command, false, value);
    if (editorRef.current) {
      editorRef.current.focus();
      handleInput();
    }
  };

  const applyFontToSelection = (fontName: string) => {
    setSelectedFont(fontName);
    document.execCommand("fontName", false, fontName);
    if (editorRef.current) {
      editorRef.current.focus();
      handleInput();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      document.execCommand("defaultParagraphSeparator", false, "p");
    }
  };

  const handlePaste = async (e: React.ClipboardEvent<HTMLDivElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    const imageFiles: File[] = [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith("image/")) {
        const f = items[i].getAsFile();
        if (f) imageFiles.push(f);
      }
    }

    if (imageFiles.length > 0) {
      e.preventDefault();
      saveCurrentSelection();
      await handleImageFiles(imageFiles);
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    setIsDragOver(false);
    if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
      const hasImage = Array.from(e.dataTransfer.files).some(
        (f) => f.type.startsWith("image/") || IMAGE_EXT_REGEX.test(f.name)
      );
      if (hasImage) {
        e.preventDefault();
        saveCurrentSelection();
        await handleImageFiles(e.dataTransfer.files);
      }
    }
  };

  const handleInsertUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const url = imageUrlInput.trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url) && !/^data:image\//i.test(url)) {
      setImageError("URL gambar harus diawali http:// atau https://.");
      return;
    }
    setImageError(null);
    insertImageSrc(url, "Gambar soal");
    setImageUrlInput("");
    setShowUrlBox(false);
  };

  return (
    <div className="border border-line-strong rounded-[3px] bg-surface overflow-hidden">
      <div className="p-2 bg-subtle border-b border-line flex flex-wrap items-center gap-1.5 text-xs">
        <div className="flex items-center gap-1 mr-1">
          <button
            type="button"
            onClick={() => applyFontToSelection("Arial")}
            className={`px-2 py-1 rounded-[3px] border text-[11px] font-sans font-medium transition-colors ${
              selectedFont === "Arial"
                ? "bg-ink text-surface border-ink"
                : "bg-surface text-ink-secondary border-line-strong hover:border-ink hover:text-ink"
            }`}
          >
            Arial
          </button>
          <button
            type="button"
            onClick={() => applyFontToSelection("Courier New")}
            className={`px-2 py-1 rounded-[3px] border text-[11px] font-mono font-medium transition-colors ${
              selectedFont === "Courier New"
                ? "bg-ink text-surface border-ink"
                : "bg-surface text-ink-secondary border-line-strong hover:border-ink hover:text-ink"
            }`}
          >
            Courier New
          </button>
        </div>

        <div className="h-4 w-px bg-line-strong mx-0.5" />

        <button
          type="button"
          title="Bold"
          onClick={() => executeCommand("bold")}
          className="p-1.5 rounded-[3px] hover:bg-line text-ink-secondary hover:text-ink transition-colors"
        >
          <Bold className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title="Italic"
          onClick={() => executeCommand("italic")}
          className="p-1.5 rounded-[3px] hover:bg-line text-ink-secondary hover:text-ink transition-colors"
        >
          <Italic className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title="Underline"
          onClick={() => executeCommand("underline")}
          className="p-1.5 rounded-[3px] hover:bg-line text-ink-secondary hover:text-ink transition-colors"
        >
          <Underline className="w-3.5 h-3.5" />
        </button>

        <div className="h-4 w-px bg-line-strong mx-0.5" />

        <button
          type="button"
          title="Rata Kiri"
          onClick={() => executeCommand("justifyLeft")}
          className="p-1.5 rounded-[3px] hover:bg-line text-ink-secondary hover:text-ink transition-colors"
        >
          <AlignLeft className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title="Rata Tengah"
          onClick={() => executeCommand("justifyCenter")}
          className="p-1.5 rounded-[3px] hover:bg-line text-ink-secondary hover:text-ink transition-colors"
        >
          <AlignCenter className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title="Rata Kanan"
          onClick={() => executeCommand("justifyRight")}
          className="p-1.5 rounded-[3px] hover:bg-line text-ink-secondary hover:text-ink transition-colors"
        >
          <AlignRight className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title="Rata Kanan-Kiri"
          onClick={() => executeCommand("justifyFull")}
          className="p-1.5 rounded-[3px] hover:bg-line text-ink-secondary hover:text-ink transition-colors"
        >
          <AlignJustify className="w-3.5 h-3.5" />
        </button>

        <div className="h-4 w-px bg-line-strong mx-0.5" />

        <button
          type="button"
          title="Bullet List"
          onClick={() => executeCommand("insertUnorderedList")}
          className="p-1.5 rounded-[3px] hover:bg-line text-ink-secondary hover:text-ink transition-colors"
        >
          <List className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title="Numbered List"
          onClick={() => executeCommand("insertOrderedList")}
          className="p-1.5 rounded-[3px] hover:bg-line text-ink-secondary hover:text-ink transition-colors"
        >
          <ListOrdered className="w-3.5 h-3.5" />
        </button>

        <div className="h-4 w-px bg-line-strong mx-0.5" />

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={async (e) => {
            if (e.target.files && e.target.files.length > 0) {
              await handleImageFiles(e.target.files);
              e.target.value = "";
            }
          }}
        />
        <button
          type="button"
          disabled={isProcessingImage}
          onClick={() => {
            saveCurrentSelection();
            fileInputRef.current?.click();
          }}
          className="px-2 py-1 rounded-[3px] border border-line-strong bg-surface hover:border-ink text-ink text-[11px] font-medium inline-flex items-center gap-1 transition-colors disabled:opacity-50"
          title="Unggah gambar (PNG, JPG, WebP, GIF, SVG, BMP, dll)"
        >
          <ImagePlus className="w-3.5 h-3.5" />
          <span>{isProcessingImage ? "Memuat..." : "Gambar"}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            saveCurrentSelection();
            setShowUrlBox((prev) => !prev);
          }}
          className={`p-1.5 rounded-[3px] border transition-colors ${
            showUrlBox
              ? "bg-ink text-surface border-ink"
              : "border-transparent hover:bg-line text-ink-secondary hover:text-ink"
          }`}
          title="Sisipkan gambar dari URL"
        >
          <Link2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {showUrlBox && (
        <form
          onSubmit={handleInsertUrl}
          className="px-3 py-2 bg-subtle border-b border-line flex items-center gap-2 text-xs"
        >
          <input
            type="url"
            placeholder="https://.../gambar.png"
            value={imageUrlInput}
            onChange={(e) => setImageUrlInput(e.target.value)}
            className="flex-1 bg-surface border border-line-strong rounded-[3px] px-2.5 py-1 text-xs text-ink focus:outline-none focus:border-ink"
          />
          <button
            type="submit"
            className="px-3 py-1 rounded-[3px] bg-signal hover:bg-signal-hover text-white font-semibold text-xs"
          >
            Sisipkan
          </button>
        </form>
      )}

      {imageError && (
        <div className="px-3 py-1.5 bg-red-50 border-b border-red-200 text-red-700 text-[11px]">
          {imageError}
        </div>
      )}

      <div
        ref={scrollWrapRef}
        className={`relative max-h-[420px] overflow-y-auto bg-surface ${
          isDragOver ? "ring-2 ring-inset ring-signal bg-signal-tint" : ""
        }`}
      >
        <div
          ref={editorRef}
          contentEditable
          onInput={handleInput}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          onMouseUp={saveCurrentSelection}
          onKeyUp={saveCurrentSelection}
          className="min-h-[240px] p-4 text-ink focus:outline-none rich-text-content leading-relaxed text-sm"
          data-placeholder={placeholder}
        />

        {/* Tombol X hapus gambar di luar DOM contentEditable agar tidak tersimpan ke database */}
        <div className="pointer-events-none absolute top-0 left-0 right-0" aria-hidden="true">
          {imageOverlays.map((ov) => (
            <button
              key={ov.key}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleRemoveImage(ov.el);
              }}
              style={{ top: ov.top, left: ov.left }}
              title="Hapus gambar"
              aria-label="Hapus gambar"
              className="pointer-events-auto absolute w-6 h-6 rounded-full bg-ink/85 hover:bg-red-600 text-white shadow-sm flex items-center justify-center transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
