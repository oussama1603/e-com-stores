'use client';

import {
  DESIGN_IMAGE_MAX_MB,
  type DesignCapabilities,
  type DesignSourceKind,
} from '@multistore/shared';
import { Frame, Globe2, ImageUp, ShieldCheck, X } from 'lucide-react';
import { useEffect, useId, useState, type DragEvent, type ReactNode } from 'react';
import { TextField } from '@/components/ui/TextField';
import { cn } from '@/lib/cn';
import type { SourceDraft } from '@/lib/design-client';

const KINDS: { kind: DesignSourceKind; label: string; icon: ReactNode }[] = [
  { kind: 'image', label: 'Image', icon: <ImageUp /> },
  { kind: 'url', label: 'Website', icon: <Globe2 /> },
  { kind: 'figma', label: 'Figma', icon: <Frame /> },
];

function unavailableReason(kind: DesignSourceKind, caps: DesignCapabilities): string | null {
  if (kind === 'url' && !caps.url) return 'Website screenshots are not set up on this server.';
  if (kind === 'figma' && !caps.figma) {
    return 'Figma links need FIGMA_ACCESS_TOKEN on the server. Export the frame as an image instead.';
  }
  return null;
}

function ImageDrop({
  file,
  onFile,
  disabled,
  error,
}: {
  file: File | null;
  onFile: (file: File | null) => void;
  disabled?: boolean;
  error?: string;
}) {
  const inputId = useId();
  const [dragging, setDragging] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    // An object URL is a browser resource that must be revoked, so it lives in an effect.
    if (!file) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    if (disabled) return;
    const dropped = event.dataTransfer.files[0];
    if (dropped) onFile(dropped);
  }

  if (file && previewUrl) {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-slate-200 p-2.5">
        <img
          src={previewUrl}
          alt=""
          className="size-14 shrink-0 rounded-md border border-slate-100 object-cover object-top"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-slate-900">{file.name}</p>
          <p className="text-xs text-slate-500">{(file.size / 1024 / 1024).toFixed(1)} MB</p>
        </div>
        <button
          type="button"
          onClick={() => onFile(null)}
          disabled={disabled}
          className="flex size-8 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 disabled:cursor-not-allowed"
          aria-label="Remove image"
        >
          <X className="size-4" />
        </button>
      </div>
    );
  }

  return (
    <div>
      <label
        htmlFor={inputId}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed px-4 py-7 text-center transition-colors duration-(--motion-duration)',
          dragging
            ? 'border-violet-500 bg-violet-50'
            : error
              ? 'border-red-300 bg-red-50/40'
              : 'border-slate-300 hover:border-violet-400 hover:bg-violet-50/40',
          disabled && 'pointer-events-none opacity-60',
        )}
      >
        <ImageUp className="size-6 text-violet-500" aria-hidden />
        <span className="text-sm font-medium text-slate-800">
          Drop a screenshot or mockup, or <span className="text-violet-700">browse</span>
        </span>
        <span className="text-xs text-slate-500">
          PNG, JPEG or WebP, up to {DESIGN_IMAGE_MAX_MB} MB
        </span>
        <input
          id={inputId}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          disabled={disabled}
          onChange={(e) => {
            onFile(e.target.files?.[0] ?? null);
            e.target.value = '';
          }}
        />
      </label>
      {error ? <p className="mt-1.5 text-sm text-red-600">{error}</p> : null}
    </div>
  );
}

/**
 * Lets the owner point at a reference design: an image, a website or a Figma
 * frame. Sources the server cannot handle are shown but disabled, with why.
 */
export function SourcePicker({
  value,
  onChange,
  capabilities,
  disabled,
  error,
}: {
  value: SourceDraft;
  onChange: (value: SourceDraft) => void;
  capabilities: DesignCapabilities;
  disabled?: boolean;
  error?: string;
}) {
  const reason = unavailableReason(value.kind, capabilities);

  return (
    <div className="flex flex-col gap-4">
      <div
        role="radiogroup"
        aria-label="Design source"
        className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1"
      >
        {KINDS.map(({ kind, label, icon }) => {
          const active = value.kind === kind;
          return (
            <button
              key={kind}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={disabled}
              onClick={() => onChange({ ...value, kind })}
              className={cn(
                'flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-md border-0 text-sm font-medium transition-[color,background-color,box-shadow] duration-(--motion-duration) ease-(--motion-ease) disabled:cursor-not-allowed [&>svg]:size-4',
                active
                  ? 'bg-white text-violet-700 shadow-sm'
                  : 'bg-transparent text-slate-600 hover:text-slate-900',
              )}
            >
              {icon}
              {label}
            </button>
          );
        })}
      </div>

      {/* Keyed by kind so each field fades in when the source changes. */}
      <div key={value.kind} className="enter-up">
        {reason ? (
          <p className="rounded-lg bg-slate-50 px-3.5 py-3 text-sm text-slate-600">{reason}</p>
        ) : value.kind === 'image' ? (
          <ImageDrop
            file={value.file}
            onFile={(file) => onChange({ ...value, file })}
            disabled={disabled}
            error={error}
          />
        ) : value.kind === 'url' ? (
          <TextField
            label="Website address"
            placeholder="https://example.com"
            icon={<Globe2 />}
            inputMode="url"
            autoComplete="off"
            dir="ltr"
            value={value.url}
            disabled={disabled}
            onChange={(e) => onChange({ ...value, url: e.target.value })}
            error={error}
            hint="We take a screenshot of the page and use only its look."
          />
        ) : (
          <TextField
            label="Figma link"
            placeholder="https://www.figma.com/design/..."
            icon={<Frame />}
            autoComplete="off"
            dir="ltr"
            value={value.figmaUrl}
            disabled={disabled}
            onChange={(e) => onChange({ ...value, figmaUrl: e.target.value })}
            error={error}
            hint="In Figma, right-click a frame, then Copy link to selection."
          />
        )}
      </div>

      <p className="flex items-start gap-2 text-xs text-slate-500">
        <ShieldCheck className="mt-px size-3.5 shrink-0 text-slate-400" aria-hidden />
        Only the picture of the design is sent to the AI, never store, customer or account data.
        Your store keeps its own name, logo, texts and products.
      </p>
    </div>
  );
}

export function sourceUnavailable(value: SourceDraft, capabilities: DesignCapabilities): boolean {
  return unavailableReason(value.kind, capabilities) !== null;
}
