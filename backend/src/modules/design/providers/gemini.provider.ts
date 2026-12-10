import { ApiError, GoogleGenAI, ThinkingLevel } from '@google/genai';
import { AI_DESIGN_JSON_SCHEMA, aiDesignSchema, type AiDesign } from '@multistore/shared';
import { env } from '../../../config/env.js';
import { logger } from '../../../lib/logger.js';
import type { DesignImage } from '../sources.js';
import {
  AiBusyError,
  AiFailedError,
  DESIGN_PROMPT,
  STYLE_HINTS_INTRO,
  type DesignAIProvider,
} from './design-ai.provider.js';

/**
 * Google Gemini through the official @google/genai SDK. The model (GEMINI_MODEL,
 * default gemini-3.8-flash) reads images and answers in the JSON schema given.
 */
export class GeminiDesignProvider implements DesignAIProvider {
  readonly name = 'gemini';
  private client: GoogleGenAI | null = null;

  get configured(): boolean {
    return Boolean(env.GEMINI_API_KEY);
  }

  private getClient(): GoogleGenAI {
    this.client ??= new GoogleGenAI({
      apiKey: env.GEMINI_API_KEY,
      // One try only: on a 429 the owner is told right away instead of waiting on retries.
      httpOptions: { timeout: 90_000, retryOptions: { attempts: 1 } },
    });
    return this.client;
  }

  /** The main model, then the fallback when the main one is busy. */
  private get models(): string[] {
    const fallback = env.GEMINI_FALLBACK_MODEL;
    return fallback && fallback !== env.GEMINI_MODEL
      ? [env.GEMINI_MODEL, fallback]
      : [env.GEMINI_MODEL];
  }

  private async ask(model: string, image: DesignImage): Promise<string | undefined> {
    try {
      const response = await this.getClient().models.generateContent({
        model,
        contents: [
          {
            role: 'user',
            parts: [
              { inlineData: { mimeType: image.mimeType, data: image.data.toString('base64') } },
              { text: DESIGN_PROMPT },
              ...(image.styleHints
                ? [
                    {
                      text: `${STYLE_HINTS_INTRO}
${image.styleHints}`,
                    },
                  ]
                : []),
            ],
          },
        ],
        config: {
          responseMimeType: 'application/json',
          responseJsonSchema: AI_DESIGN_JSON_SCHEMA,
          temperature: 0.4,
          // Reading a style is quick work; low thinking keeps the answer fast.
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
      return response.text;
    } catch (error) {
      // 429 is the quota; 5xx answers mean Google is overloaded. Both pass in a minute.
      if (error instanceof ApiError && (error.status === 429 || error.status >= 500)) {
        logger.info({ model, status: error.status }, 'Gemini model busy');
        throw new AiBusyError();
      }
      // No answer within the time limit: Google is slow right now, the same as busy.
      if (
        error instanceof Error &&
        (error.name === 'AbortError' || error.name === 'TimeoutError')
      ) {
        logger.info({ model }, 'Gemini model too slow');
        throw new AiBusyError();
      }
      logger.warn({ err: error, model }, 'Gemini request failed');
      throw new AiFailedError('Gemini request failed', { cause: error });
    }
  }

  async describeDesign(image: DesignImage): Promise<AiDesign> {
    let text: string | undefined;
    for (const [index, model] of this.models.entries()) {
      try {
        text = await this.ask(model, image);
        break;
      } catch (error) {
        // Only a busy model moves on to the fallback; other failures are reported as they are.
        if (!(error instanceof AiBusyError) || index === this.models.length - 1) throw error;
      }
    }

    if (!text) throw new AiFailedError('Gemini returned an empty answer');
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch (error) {
      throw new AiFailedError('Gemini returned invalid JSON', { cause: error });
    }
    return aiDesignSchema.parse(json);
  }
}
