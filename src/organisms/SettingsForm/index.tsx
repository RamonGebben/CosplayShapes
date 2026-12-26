'use client';

import type { Dispatch } from 'react';
import { Input } from '~/atoms/Input';
import { Select } from '~/atoms/Select';
import { Small } from '~/atoms/Typography';
import { FieldRow, describedBy } from '~/molecules/FieldRow';
import { SegmentedControl } from '~/molecules/SegmentedControl';
import { ToggleField } from '~/molecules/ToggleField';
import type {
  FieldErrors,
  GeneratorAction,
  GeneratorState,
} from '~/utils/generatorState';
import {
  MATERIALS,
  getMaterial,
  type JoinStyle,
  type MaterialId,
} from '~/utils/materials';
import type { Fact } from '~/utils/pattern';
import { hasRoundFields, type Shape, type ShapeMeasure } from '~/utils/shapes';
import type { Unit } from '~/utils/units';
import { Column } from './components/Column';
import { MeasureHelp } from './components/MeasureHelp';
import { Readout } from './components/Readout';
import { Section } from './components/Section';
import { SizeControls } from './components/SizeControls';

const UNIT_NAMES: Record<Unit, string> = {
  cm: 'centimetres',
  in: 'inches',
};

export interface SettingsFormProps {
  shape: Shape;
  state: GeneratorState;
  errors: FieldErrors;
  dispatch: Dispatch<GeneratorAction>;
  /** Lights the edges a measurement belongs to while it is being edited. */
  onEdge: (edge: string) => void;
  facts: Array<Fact>;
  notes: Array<string>;
}

/** What Compensate for thickness means for how this shape is measured. */
const compensateHint = (measure: ShapeMeasure = 'around', join: JoinStyle) => {
  if (measure === 'around')
    return 'Measure the body or form it goes around. The pattern is drawn at the middle of the material so it still fits.';
  if (measure === 'outside')
    return 'Measure the outside of the finished piece. The material goes inside those sizes and the pattern is drawn at its middle.';
  // Only foam and Worbla get bevels; other materials just meet at the edge.
  return join === 'butt'
    ? 'Measure the outside of the finished piece. Each piece is its outside face, and the bevels on its edges take the material inwards.'
    : 'Measure the outside of the finished piece. Each piece is its outside face.';
};

export const SettingsForm = ({
  shape,
  state,
  errors,
  dispatch,
  onEdge,
  facts,
  notes,
}: SettingsFormProps) => {
  const material = getMaterial(state.material);
  const field = (key: string) => ({
    id: `field-${key}`,
    'aria-invalid': errors[key] ? true : undefined,
    'aria-describedby': describedBy(`field-${key}`, errors[key]),
  });
  return (
    <Column
      as="form"
      $inset="panel"
      $gap="m"
      aria-label="Pattern settings"
      onSubmit={event => event.preventDefault()}
    >
      <Small $measure={60}>{shape.intro}</Small>
      <SegmentedControl
        label="Units"
        options={[
          { value: 'cm', label: 'Metric (cm)' },
          { value: 'in', label: 'Imperial (in)' },
        ]}
        value={state.unit}
        onChange={unit => dispatch({ type: 'unit', unit })}
      />
      <Section title="Size" aside={`Example: ${shape.example.toLowerCase()}`}>
        {hasRoundFields(shape) && <MeasureHelp />}
        <SizeControls
          shape={shape}
          state={state}
          errors={errors}
          dispatch={dispatch}
          unitName={UNIT_NAMES[state.unit]}
          onEdge={onEdge}
        />
      </Section>
      <Section title="Material" aside={material.name}>
        <FieldRow id="field-material" label="Material">
          <Select
            id="field-material"
            value={state.material}
            onChange={event =>
              dispatch({
                type: 'material',
                material: event.target.value as MaterialId,
              })
            }
          >
            {MATERIALS.map(item => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </Select>
        </FieldRow>
        <FieldRow
          id="field-thickness"
          label="Thickness"
          unit="mm"
          unitName="millimetres"
          error={errors.thickness}
        >
          <Input
            {...field('thickness')}
            inputMode="decimal"
            autoComplete="off"
            value={state.thickness}
            onChange={event =>
              dispatch({ type: 'thickness', value: event.target.value })
            }
          />
        </FieldRow>
        <ToggleField
          label="Compensate for thickness"
          hint={compensateHint(shape.measure, material.join)}
          checked={state.compensate}
          onChange={value => dispatch({ type: 'compensate', value })}
        />
        <ToggleField
          label="Seam allowance"
          hint={
            material.join === 'butt'
              ? 'Usually off for foam and Worbla: cut edges butt together.'
              : 'Adds a cutting margin outside the stitch line.'
          }
          checked={state.seam}
          onChange={value => dispatch({ type: 'seam', value })}
        />
        {state.seam && (
          <FieldRow
            id="field-seamAmount"
            label="Allowance"
            unit={state.unit}
            unitName={UNIT_NAMES[state.unit]}
            error={errors.seamAmount}
          >
            <Input
              {...field('seamAmount')}
              inputMode="decimal"
              autoComplete="off"
              value={state.seamAmount}
              onChange={event =>
                dispatch({ type: 'seamAmount', value: event.target.value })
              }
            />
          </FieldRow>
        )}
      </Section>
      <Readout
        facts={facts}
        unit={state.unit}
        notes={[material.joinNote, ...notes]}
      />
    </Column>
  );
};
