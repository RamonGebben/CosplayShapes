'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ActionButton } from '~/atoms/ActionButton';
import { CloseButton } from '~/atoms/CloseButton';
import { EmbedFrame } from '~/atoms/EmbedFrame';
import { Grid } from '~/atoms/Grid';
import { Row } from '~/atoms/Row';
import { Stack } from '~/atoms/Stack';
import { TextLink } from '~/atoms/TextLink';
import { Caption, Heading, Label, Small } from '~/atoms/Typography';
import { SegmentedControl } from '~/molecules/SegmentedControl';
import type { EmbedMode, EmbedTheme } from '~/utils/embedProtocol';
import {
  EMBED_SANDBOX,
  EMBED_SIZES,
  embedSnippet,
  embedUrl,
  type EmbedSize,
} from '~/utils/embedSnippet';
import { EMBED_GUIDE_PATH } from '~/utils/seo';
import type { ShapeSlug } from '~/utils/shapes';
import { Code } from './components/Code';
import { Sheet } from './components/Sheet';

export interface EmbedDialogProps {
  open: boolean;
  onClose: () => void;
  slug: ShapeSlug;
  /** The pattern's share query: `toSearch(state)`. */
  search: string;
  summary: string;
}

type CopyStatus = 'idle' | 'copied' | 'failed';

const COPY_MESSAGES: Record<CopyStatus, string> = {
  idle: '',
  copied: 'Copied. Paste it into your page’s HTML.',
  failed: 'It couldn’t be copied. Select the code and copy it.',
};

/**
 * Builds the `<iframe>` a creator pastes into a blog or tutorial: what
 * readers can do, which colours, what size, with the embed live beside it.
 */
export const EmbedDialog = ({
  open,
  onClose,
  slug,
  search,
  summary,
}: EmbedDialogProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const id = useId();
  const titleId = `${id}-title`;
  const ids = {
    mode: `${id}-mode`,
    theme: `${id}-theme`,
    size: `${id}-size`,
    code: `${id}-code`,
  };
  const [mode, setMode] = useState<EmbedMode>('view');
  const [theme, setTheme] = useState<EmbedTheme>('auto');
  const [size, setSize] = useState<EmbedSize>('responsive');
  const [copy, setCopy] = useState<CopyStatus>('idle');
  const snippet = embedSnippet({ slug, search, summary, mode, theme, size });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  const choose =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value);
      setCopy('idle');
    };

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopy('copied');
    } catch {
      setCopy('failed');
    }
  };

  return (
    <Sheet
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={() => {
        if (open) onClose();
      }}
    >
      <Row
        $justify="between"
        $gap="s"
        $padding="base"
        $surface="primary"
        $border="ink"
        $borderSides="bottom"
      >
        <Heading id={titleId}>Embed this pattern</Heading>
        <CloseButton aria-label="Close" onClick={onClose}>
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M3 3l10 10M13 3 3 13" />
          </svg>
        </CloseButton>
      </Row>
      <Stack $padding="base" $gap="base">
        <Small $measure={64}>
          Put this pattern in a blog post or tutorial. Readers see the 3D shape
          and the flat pattern, with a link back to the full generator.{' '}
          <TextLink href={EMBED_GUIDE_PATH} target="_blank">
            How embedding works ↗
          </TextLink>
        </Small>
        <Grid $columns={{ base: 1, mobile: 2 }} $gap="base">
          <Stack $gap="xs">
            <Label as="span" id={ids.mode}>
              Readers can
            </Label>
            <SegmentedControl
              label="Readers can"
              labelledBy={ids.mode}
              options={[
                { value: 'view', label: 'Look' },
                { value: 'edit', label: 'Resize' },
              ]}
              value={mode}
              onChange={choose(setMode)}
            />
          </Stack>
          <Stack $gap="xs">
            <Label as="span" id={ids.theme}>
              Colours
            </Label>
            <SegmentedControl
              label="Colours"
              labelledBy={ids.theme}
              options={[
                { value: 'auto', label: 'Auto' },
                { value: 'light', label: 'Light' },
                { value: 'dark', label: 'Dark' },
              ]}
              value={theme}
              onChange={choose(setTheme)}
            />
          </Stack>
        </Grid>
        <Stack $gap="xs">
          <Label as="span" id={ids.size}>
            Size
          </Label>
          <SegmentedControl
            label="Size"
            labelledBy={ids.size}
            options={(Object.keys(EMBED_SIZES) as Array<EmbedSize>).map(
              key => ({ value: key, label: EMBED_SIZES[key].label }),
            )}
            value={size}
            onChange={choose(setSize)}
          />
        </Stack>
        {open && (
          <EmbedFrame
            title="Preview of the embed"
            // This host, so a local or preview build shows its own embed.
            src={embedUrl({ slug, search, mode, theme, origin: '' })}
            height={Math.min(EMBED_SIZES[size].height, 360)}
            sandbox={EMBED_SANDBOX}
            loading="lazy"
          />
        )}
        <Stack $gap="xs">
          <Label htmlFor={ids.code}>Embed code</Label>
          <Code
            id={ids.code}
            readOnly
            rows={7}
            value={snippet}
            onFocus={event => event.currentTarget.select()}
          />
        </Stack>
        <Row $justify="between" $wrap $gap="s">
          <Caption role="status" $tone={copy === 'failed' ? 'error' : 'muted'}>
            {COPY_MESSAGES[copy]}
          </Caption>
          <ActionButton type="button" $variant="primary" onClick={onCopy}>
            Copy code
          </ActionButton>
        </Row>
      </Stack>
    </Sheet>
  );
};
