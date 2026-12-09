import { Fragment, type Dispatch } from 'react';
import { ToggleField } from '~/molecules/ToggleField';
import type {
  FieldErrors,
  GeneratorAction,
  GeneratorState,
} from '~/utils/generatorState';
import type { Shape } from '~/utils/shapes';
import { Choice } from './components/Choice';
import { Measurement } from './components/Measurement';

export interface SizeControlsProps {
  shape: Shape;
  state: GeneratorState;
  errors: FieldErrors;
  dispatch: Dispatch<GeneratorAction>;
  /** Spoken name of the length unit, such as "centimetres". */
  unitName: string;
  /** Lights the edges a measurement belongs to while it is being edited. */
  onEdge: (edge: string) => void;
  /** Show only what this option reveals; leave out for the top level. */
  under?: string;
}

/**
 * A shape's measurements, choices and toggles. Anything an option reveals
 * sits right under that option's toggle, and only while it is on.
 */
export const SizeControls = ({
  shape,
  state,
  errors,
  dispatch,
  unitName,
  onEdge,
  under,
}: SizeControlsProps) => {
  const here = <T extends { when?: string }>(items: Array<T>) =>
    items.filter(item => item.when === under);
  return (
    <>
      {here(shape.fields).map(field => (
        <Measurement
          key={field.key}
          field={field}
          state={state}
          errors={errors}
          dispatch={dispatch}
          unitName={unitName}
          onFocus={() => onEdge(field.edge)}
        />
      ))}
      {here(shape.choices ?? []).map(choice => (
        <Choice
          key={choice.key}
          choice={choice}
          value={state.choices[choice.key] ?? choice.example}
          onChange={value =>
            dispatch({ type: 'choice', key: choice.key, value })
          }
        />
      ))}
      {here(shape.options).map(option => (
        <Fragment key={option.key}>
          <ToggleField
            label={option.label}
            hint={option.hint}
            checked={Boolean(state.options[option.key])}
            onChange={value =>
              dispatch({ type: 'option', key: option.key, value })
            }
          />
          {state.options[option.key] && (
            <SizeControls
              shape={shape}
              state={state}
              errors={errors}
              dispatch={dispatch}
              unitName={unitName}
              onEdge={onEdge}
              under={option.key}
            />
          )}
        </Fragment>
      ))}
    </>
  );
};
