import * as Blockly from 'blockly';

const REASON = 'cuagri-duplicate';

/**
 * MakeCode allows one "on button X pressed" handler per button; extra ones are greyed out.
 * The top-most block of each button stays active, the others are disabled (so they are dropped from the
 * exported code and the simulator) and get a warning icon explaining why.
 */
export function markDuplicateHandlers(ws: Blockly.Workspace, message: (button: string) => string) {
  const groups = new Map<string, Blockly.Block[]>();
  for (const b of ws.getBlocksByType('mb_on_button', false)) {
    const key = String(b.getFieldValue('BTN'));
    const list = groups.get(key) ?? [];
    list.push(b);
    groups.set(key, list);
  }
  for (const [button, list] of groups) {
    list.sort((a, b) => {
      const pa = a.getRelativeToSurfaceXY();
      const pb = b.getRelativeToSurfaceXY();
      return pa.y - pb.y || pa.x - pb.x;
    });
    list.forEach((b, i) => {
      const dup = i > 0;
      if (b.hasDisabledReason(REASON) !== dup) b.setDisabledReason(dup, REASON);
      b.setWarningText(dup ? message(button === 'AB' ? 'A+B' : button) : null);
    });
  }
}
