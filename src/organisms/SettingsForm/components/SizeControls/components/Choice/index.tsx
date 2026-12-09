import { FieldRow } from '~/molecules/FieldRow';
import { SegmentedControl } from '~/molecules/SegmentedControl';
import type { ShapeChoice } from '~/utils/shapes';

export interface ChoiceProps {
  choice: ShapeChoice;
  value: string;
  onChange: (value: string) => void;
}

/** A labelled pick between a shape's ways of doing something, with its hint. */
export const Choice = ({ choice, value, onChange }: ChoiceProps) => {
  const id = `field-${choice.key}`;
  const picked = choice.values.find(item => item.value === value);
  return (
    <FieldRow id={id} label={choice.label} hint={picked?.hint} group>
      <SegmentedControl
        label={choice.label}
        labelledBy={`${id}-label`}
        describedBy={picked ? `${id}-hint` : undefined}
        options={choice.values}
        value={value}
        onChange={onChange}
      />
    </FieldRow>
  );
};
