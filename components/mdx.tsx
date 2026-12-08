import defaultMdxComponents from 'fumadocs-ui/mdx';
import type { MDXComponents } from 'mdx/types';

import { Accordion, AccordionItem } from './mdx/accordion';
import { Audio } from './mdx/audio';
import { Badge } from './mdx/badge';
import { Card, CardGrid, Cards } from './mdx/card';
import { Callout } from './mdx/callout';
import { Checklist, ChecklistItem } from './mdx/checklist';
import { Embed } from './mdx/embed';
import { FileCard } from './mdx/file-card';
import { Figure } from './mdx/figure';
import { Gallery } from './mdx/gallery';
import { Quote } from './mdx/quote';
import { Region, Regions } from './mdx/region';
import { Stat, Stats } from './mdx/stats';
import { File, Files, Folder } from './mdx/files';
import { Step, Steps } from './mdx/steps';
import { Tab, Tabs } from './mdx/tabs';
import { Video } from './mdx/video';

export function getMDXComponents(components?: MDXComponents) {
  return {
    ...defaultMdxComponents,
    Steps,
    Step,
    Tabs,
    Tab,
    Accordion,
    AccordionItem,
    Callout,
    Cards,
    CardGrid,
    Card,
    Badge,
    Checklist,
    ChecklistItem,
    Figure,
    Gallery,
    FileCard,
    Quote,
    Regions,
    Region,
    Stats,
    Stat,
    Files,
    Folder,
    File,
    Video,
    Embed,
    Audio,
    ...components,
  } satisfies MDXComponents;
}


declare global {
  type MDXProvidedComponents = ReturnType<typeof getMDXComponents>;
}
