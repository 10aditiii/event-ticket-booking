import { useState } from 'react';
import { errorMessage } from './errors';

/**
 * Runs an async action for a form: tracks "busy" so the button can be disabled,
 * and turns any thrown error into a message to display.
 */
export function useSubmit() {
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function run(action: () => Promise<void>): Promise<boolean> {
    setError(null);
    setSubmitting(true);
    try {
      await action();
      return true;
    } catch (caught) {
      setError(errorMessage(caught));
      return false;
    } finally {
      setSubmitting(false);
    }
  }

  return { error, submitting, run, setError };
}
