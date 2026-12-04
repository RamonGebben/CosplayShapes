import { Grid } from '~/atoms/Grid';
import { SegmentButton } from '~/atoms/SegmentButton';

export interface SegmentedControlProps<T extends string> {
  label: string;
  /** A visible label's id, used instead of `label` when there is one. */
  labelledBy?: string;
  /** Ids of text that describes the current pick. */
  describedBy?: string;
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
}

export const SegmentedControl = <T extends string>({
  label,
  labelledBy,
  describedBy,
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) => (
  <Grid
    role="group"
    aria-label={labelledBy ? undefined : label}
    aria-labelledby={labelledBy}
    aria-describedby={describedBy}
    $columns={`repeat(${options.length}, 1fr)`}
    $border="ink"
  >
    {options.map(option => (
      <SegmentButton
        key={option.value}
        aria-pressed={option.value === value}
        onClick={() => onChange(option.value)}
      >
        {option.label}
      </SegmentButton>
    ))}
  </Grid>
);
