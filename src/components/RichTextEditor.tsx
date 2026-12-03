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
} from "lucide-react";

interface RichTextEditorProps {
  initialContent: string;
  initialFontFamily?: string;
  onChange: (htmlContent: string, fontFamily: string) => void;
  placeholder?: string;
}

export default function RichTextEditor({
  initialContent,
  initialFontFamily = "Arial",
  onChange,
  placeholder = "Ketik isi soal...",
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const [selectedFont, setSelectedFont] = useState<string>(initialFontFamily);
  const isUpdatingFromProps = useRef(false);

  useEffect(() => {
    if (editorRef.current && initialContent !== editorRef.current.innerHTML) {
      isUpdatingFromProps.current = true;
      editorRef.current.innerHTML = initialContent || "";
      isUpdatingFromProps.current = false;
    }
  }, [initialContent]);

  const handleInput = useCallback(() => {
    if (isUpdatingFromProps.current || !editorRef.current) return;
    onChange(editorRef.current.innerHTML, "Arial");
  }, [onChange]);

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
      </div>

      <div
        ref={editorRef}
        contentEditable
        onInput={handleInput}
        onKeyDown={handleKeyDown}
        className="min-h-[220px] max-h-[380px] p-4 overflow-y-auto text-ink bg-surface focus:outline-none rich-text-content leading-relaxed text-sm"
        data-placeholder={placeholder}
      />
    </div>
  );
}
