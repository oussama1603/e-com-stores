import {
  DESIGN_IMAGE_MAX_MB,
  DESIGN_IMAGE_TYPES,
  designUrlSchema,
  figmaLinkSchema,
  type ApiSuccess,
  type DesignGenerateResult,
  type DesignSourceKind,
} from '@multistore/shared';
import { api } from './api-client';

/** What the owner has entered in the source picker, valid or not. */
export interface SourceDraft {
  kind: DesignSourceKind;
  file: File | null;
  url: string;
  figmaUrl: string;
}

export const EMPTY_SOURCE: SourceDraft = { kind: 'image', file: null, url: '', figmaUrl: '' };

export type DesignSource =
  { kind: 'image'; file: File } | { kind: 'url'; url: string } | { kind: 'figma'; url: string };

/** The source ready to send, or the message to show under the field. */
export function checkSource(draft: SourceDraft): { source: DesignSource } | { error: string } {
  switch (draft.kind) {
    case 'image': {
      const { file } = draft;
      if (!file) return { error: 'Choose an image of the design' };
      if (!(DESIGN_IMAGE_TYPES as readonly string[]).includes(file.type)) {
        return { error: 'Use a PNG, JPEG or WebP image' };
      }
      if (file.size > DESIGN_IMAGE_MAX_MB * 1024 * 1024) {
        return { error: `The image must be ${String(DESIGN_IMAGE_MAX_MB)} MB or smaller` };
      }
      return { source: { kind: 'image', file } };
    }
    case 'url': {
      const parsed = designUrlSchema.safeParse(draft.url);
      return parsed.success
        ? { source: { kind: 'url', url: parsed.data } }
        : { error: parsed.error.issues[0]?.message ?? 'Enter a website address' };
    }
    case 'figma': {
      const parsed = figmaLinkSchema.safeParse(draft.figmaUrl);
      return parsed.success
        ? { source: { kind: 'figma', url: parsed.data } }
        : { error: parsed.error.issues[0]?.message ?? 'Paste a Figma link' };
    }
  }
}

/** Asks the API to read the reference and save the result as the store's draft design. */
export async function generateDesign(
  storeId: string,
  source: DesignSource,
): Promise<DesignGenerateResult> {
  const body = new FormData();
  body.set('source', source.kind);
  if (source.kind === 'image') body.set('image', source.file);
  else body.set('url', source.url);
  const { data } = await api.post<ApiSuccess<DesignGenerateResult>>(
    `/api/stores/${encodeURIComponent(storeId)}/design/generate`,
    body,
  );
  return data;
}
