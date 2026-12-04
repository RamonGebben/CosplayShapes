import type { Fact } from '~/utils/pattern';
import type { Unit } from '~/utils/units';
import { Caption } from '~/atoms/Typography';
import { formatFact } from '~/utils/patternText';
import { List } from './components/List';
import { Wrapper } from './components/Wrapper';

/** What the pattern works out to, so the numbers can be checked. */
export const Readout = ({
  facts,
  unit,
  notes,
}: {
  facts: Array<Fact>;
  unit: Unit;
  notes: Array<string>;
}) => (
  <Wrapper as="section" aria-label="Pattern measurements" $gap="s">
    <List>
      {facts.map(fact => (
        <div key={fact.label}>
          <dt>{fact.label}</dt>
          <dd>{formatFact(fact, unit)}</dd>
        </div>
      ))}
    </List>
    {notes.map(note => (
      <Caption key={note} $measure={60}>
        {note}
      </Caption>
    ))}
  </Wrapper>
);
