import { Checkbox } from '~/atoms/Checkbox';
import { Row } from '~/atoms/Row';
import { Stack } from '~/atoms/Stack';
import { Caption, Small } from '~/atoms/Typography';

export interface ToggleFieldProps {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export const ToggleField = ({
  label,
  hint,
  checked,
  onChange,
}: ToggleFieldProps) => (
  <Row as="label" $align="start" $gap="s">
    <Checkbox
      checked={checked}
      onChange={event => onChange(event.target.checked)}
    />
    <Stack as="span" $gap="xxs">
      <Small as="strong" $weight="bold">
        {label}
      </Small>
      {hint && <Caption as="span">{hint}</Caption>}
    </Stack>
  </Row>
);
