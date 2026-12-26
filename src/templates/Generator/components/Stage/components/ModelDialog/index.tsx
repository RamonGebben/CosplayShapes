'use client';

import { useEffect, useId, useRef } from 'react';
import { Box } from '~/atoms/Box';
import { CloseButton } from '~/atoms/CloseButton';
import { Row } from '~/atoms/Row';
import { Caption, Heading } from '~/atoms/Typography';
import { ModelView } from '~/organisms/ModelView';
import type { ModelSpec } from '~/utils/pattern';
import { ModelArea } from './components/ModelArea';
import { Sheet } from './components/Sheet';

export interface ModelDialogProps {
  open: boolean;
  onClose: () => void;
  model: ModelSpec;
  /** The measurement whose edges are lit. */
  highlight?: string;
  shapeName: string;
  /** Called when WebGL can't run, after the dialog has closed itself. */
  onUnavailable?: () => void;
}

/**
 * The finished shape full screen, to turn, zoom and slide for a close look
 * at how the pieces meet.
 */
export const ModelDialog = ({
  open,
  onClose,
  model,
  highlight,
  shapeName,
  onUnavailable,
}: ModelDialogProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = `${useId()}-title`;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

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
        <Heading id={titleId}>{shapeName}, finished</Heading>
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
      <ModelArea $surface="primary">
        {/* Only while open: a hidden second model would hold a WebGL context. */}
        {open && (
          <ModelView
            model={model}
            highlight={highlight}
            label={`${shapeName}, finished`}
            onUnavailable={() => {
              onClose();
              onUnavailable?.();
            }}
            zoomable
          />
        )}
      </ModelArea>
      <Box $paddingX="base" $paddingY="s">
        <Caption $tone="muted">
          Drag to turn it. Scroll or pinch to zoom. Shift-drag or drag with two
          fingers to slide it. Home puts it back.
        </Caption>
      </Box>
    </Sheet>
  );
};
