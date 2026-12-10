'use client';

import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_UPLOAD_MB,
  MAX_PRODUCT_IMAGES,
  type ApiSuccess,
  type ProductImageInput,
  type UploadedImage,
} from '@multistore/shared';
import { ChevronLeft, ChevronRight, ImagePlus, Loader2, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type DragEvent } from 'react';
import { api } from '@/lib/api-client';
import { errorMessage } from '@/lib/api-error';
import { cn } from '@/lib/cn';

/**
 * Uploads images to the store's upload endpoint and manages the ordered list.
 * The first image is the product's cover. Files are uploaded as soon as they are
 * chosen; the product only references them once the form is saved.
 */
export function ImageUploader({
  storeId,
  value,
  onChange,
  error,
}: {
  storeId: string;
  value: ProductImageInput[];
  onChange: (images: ProductImageInput[]) => void;
  error?: string;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  // Latest list, so uploads that finish after another change are appended correctly.
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  }, [value]);

  const remaining = MAX_PRODUCT_IMAGES - value.length - uploading;

  async function upload(fileList: FileList | File[]) {
    setUploadError(null);
    const files = Array.from(fileList);
    const valid = files.filter(
      (f) =>
        (ALLOWED_IMAGE_TYPES as readonly string[]).includes(f.type) &&
        f.size <= MAX_IMAGE_UPLOAD_MB * 1024 * 1024,
    );
    if (valid.length < files.length) {
      setUploadError(
        `Only JPEG, PNG, WebP or GIF images up to ${MAX_IMAGE_UPLOAD_MB} MB are accepted.`,
      );
    }
    const accepted = valid.slice(0, Math.max(0, remaining));
    if (valid.length > accepted.length) {
      setUploadError(`A product can have at most ${MAX_PRODUCT_IMAGES} images.`);
    }
    if (accepted.length === 0) return;

    const form = new FormData();
    for (const file of accepted) form.append('files', file);

    setUploading((n) => n + accepted.length);
    try {
      const { data } = await api.post<ApiSuccess<UploadedImage[]>>(
        `/api/stores/${storeId}/uploads/images`,
        form,
      );
      onChange([...latest.current, ...data]);
    } catch (err) {
      setUploadError(errorMessage(err, 'The upload failed. Please try again.'));
    } finally {
      setUploading((n) => n - accepted.length);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  function move(index: number, delta: number) {
    const next = [...value];
    const [item] = next.splice(index, 1);
    if (!item) return;
    next.splice(index + delta, 0, item);
    onChange(next);
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files.length) void upload(e.dataTransfer.files);
  }

  const message = uploadError ?? error;

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {value.map((image, index) => (
          <div
            key={image.storageKey}
            className="group relative aspect-square overflow-hidden rounded-lg border border-slate-200 bg-slate-50"
          >
            <img src={image.url} alt="" className="size-full object-cover" />
            {index === 0 ? (
              <span className="absolute start-2 top-2 rounded-md bg-violet-600 px-1.5 py-0.5 text-[11px] font-medium text-white">
                Cover
              </span>
            ) : null}
            <button
              type="button"
              onClick={() => onChange(value.filter((_, i) => i !== index))}
              className="absolute end-2 top-2 flex size-7 cursor-pointer items-center justify-center rounded-full border-0 bg-white/95 text-slate-600 shadow-sm hover:text-red-600"
              aria-label={`Remove image ${index + 1}`}
            >
              <X className="size-4" />
            </button>
            <div className="absolute inset-x-2 bottom-2 flex justify-between opacity-100 transition-opacity sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
              <button
                type="button"
                onClick={() => move(index, -1)}
                disabled={index === 0}
                className="flex size-7 cursor-pointer items-center justify-center rounded-full border-0 bg-white/95 text-slate-600 shadow-sm hover:text-violet-700 disabled:invisible"
                aria-label={`Move image ${index + 1} earlier`}
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => move(index, 1)}
                disabled={index === value.length - 1}
                className="flex size-7 cursor-pointer items-center justify-center rounded-full border-0 bg-white/95 text-slate-600 shadow-sm hover:text-violet-700 disabled:invisible"
                aria-label={`Move image ${index + 1} later`}
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        ))}

        {Array.from({ length: uploading }, (_, i) => (
          <div
            key={`uploading-${i}`}
            className="flex aspect-square items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-violet-600"
          >
            <Loader2 className="size-6 animate-spin" aria-label="Uploading" />
          </div>
        ))}

        {remaining > 0 ? (
          <label
            htmlFor={inputId}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            className={cn(
              'flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed px-3 text-center transition-colors duration-150',
              dragOver
                ? 'border-violet-500 bg-violet-50 text-violet-700'
                : 'border-slate-300 text-slate-500 hover:border-violet-400 hover:bg-violet-50/40 hover:text-violet-700',
            )}
          >
            <ImagePlus className="size-6" aria-hidden />
            <span className="text-xs font-medium">Add images</span>
            <span className="text-[11px] text-slate-400">or drop them here</span>
          </label>
        ) : null}
      </div>

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        multiple
        accept={ALLOWED_IMAGE_TYPES.join(',')}
        className="sr-only"
        onChange={(e) => e.target.files && void upload(e.target.files)}
      />

      {message ? (
        <p className="text-sm text-red-600" role="alert">
          {message}
        </p>
      ) : (
        <p className="text-sm text-slate-500">
          Up to {MAX_PRODUCT_IMAGES} images, JPEG, PNG, WebP or GIF, {MAX_IMAGE_UPLOAD_MB} MB each.
          The first image is the cover.
        </p>
      )}
    </div>
  );
}
