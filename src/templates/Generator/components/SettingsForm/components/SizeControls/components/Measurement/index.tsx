import type { Dispatch } from 'react';
import { Input } from '~/atoms/Input';
import { FieldRow, describedBy } from '~/molecules/FieldRow';
import type {
  FieldErrors,
  GeneratorAction,
  GeneratorState,
} from '~/utils/generatorState';
import { isRoundField, type ShapeField } from '~/utils/shapes';
import { RoundPair } from '../RoundPair';

export interface MeasurementProps {
  field: ShapeField;
  state: GeneratorState;
  errors: FieldErrors;
  dispatch: Dispatch<GeneratorAction>;
  /** Spoken name of the length unit, such as "centimetres". */
  unitName: string;
  /** Lights the edges this measurement belongs to. */
  onFocus: () => void;
}

/** One measurement: a round pair, or a single length or count row. */
export const Measurement = ({
  field,
  state,
  errors,
  dispatch,
  unitName,
  onFocus,
}: MeasurementProps) => {
  if (isRoundField(field))
    return (
      <RoundPair
        field={field}
        state={state}
        errors={errors}
        dispatch={dispatch}
        unitName={unitName}
        onFocus={onFocus}
      />
    );
  const id = `field-${field.key}`;
  const error = errors[field.key];
  return (
    <FieldRow
      id={id}
      label={field.label}
      unit={field.kind === 'length' ? state.unit : (field.unit ?? '')}
      unitName={field.kind === 'length' ? unitName : field.unitName}
      error={error}
      hint={field.hint}
    >
      <Input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, field.hint)}
        inputMode={field.kind === 'count' ? 'numeric' : 'decimal'}
        autoComplete="off"
        value={state.dims[field.key]}
        onFocus={onFocus}
        onChange={event =>
          dispatch({ type: 'dim', key: field.key, value: event.target.value })
        }
      />
    </FieldRow>
  );
};
