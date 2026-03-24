export type IslandDirective = "load" | "idle" | "visible" | `media:${string}`;

export type IslandRenderer = (
  name: string,
  props?: Record<string, unknown>,
  directive?: IslandDirective,
) => string;

export interface PageContext {
  params: Record<string, string>;
  pathname: string;
  request: Request;
  island: IslandRenderer;
}

export type PageModule = {
  default: (context: PageContext) => string | Promise<string>;
};

export interface NexarAppOptions {
  rootDir: string;
  pagesDir?: string;
  islandsDir?: string;
  staticDir?: string;
}

export interface CompiledRoute {
  filePath: string;
  pattern: RegExp;
  paramNames: string[];
  pathname: string;
}
