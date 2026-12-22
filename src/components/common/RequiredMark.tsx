// The "required" marker used on every form: a red asterisk after the label, and the line that explains it.
import { AppText } from './AppText';

/** " *" after a label (nest it inside the label's AppText). Screen readers hear "required". */
export function RequiredStar() {
  return (
    <AppText variant="bodyStrong" color="danger" accessibilityLabel="required">
      {' *'}
    </AppText>
  );
}

/** "Questions marked * must be answered." - put once above a form that uses RequiredStar. */
export function RequiredNote({ text = 'Questions marked * must be answered.' }: { text?: string }) {
  const [before, after] = text.split('*');
  return (
    <AppText variant="body" color="textMuted">
      {before}
      <AppText variant="bodyStrong" color="danger">*</AppText>
      {after}
    </AppText>
  );
}
