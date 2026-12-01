import { SegmentButton } from '~/atoms/SegmentButton';
import { Group } from './components/Group';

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
  <Group
    role="group"
    aria-label={labelledBy ? undefined : label}
    aria-labelledby={labelledBy}
    aria-describedby={describedBy}
    $count={options.length}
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
  </Group>
);
