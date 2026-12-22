import {parseMarkdown,CvDocument} from './unifiedStudio';

/** Public parser entry point used by the Raw Markdown workflow. */
export type {CvDocument};
export function parseMarkdownToCv(markdown:string):CvDocument{return parseMarkdown(markdown)}
