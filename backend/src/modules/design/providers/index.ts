import { env } from '../../../config/env.js';
import type { DesignAIProvider } from './design-ai.provider.js';
import { GeminiDesignProvider } from './gemini.provider.js';

export * from './design-ai.provider.js';

/**
 * Placeholder for AI_PROVIDER=claude: the interface is ready, the provider is
 * not written yet. It reports itself as not configured, so the app keeps
 * working with the default template.
 */
class UnavailableProvider implements DesignAIProvider {
  readonly configured = false;
  constructor(readonly name: string) {}
  describeDesign(): never {
    throw new Error(`The ${this.name} design provider is not available yet`);
  }
}

function createProvider(): DesignAIProvider {
  switch (env.AI_PROVIDER) {
    case 'gemini':
      return new GeminiDesignProvider();
    case 'claude':
      return new UnavailableProvider('claude');
  }
}

export const designAI: DesignAIProvider = createProvider();
