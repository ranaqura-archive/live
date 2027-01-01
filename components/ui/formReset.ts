import type { FormEvent } from "react";

/**
 * `onReset` handler for every <form> that submits a Server Action.
 *
 * React resets such a form once its action has finished. When the action returns validation errors instead of
 * redirecting, that silently throws away what was typed: uncontrolled fields go back to their defaultValue, and even
 * controlled <select>s and checkboxes return to the option they had when the form was mounted (React only keeps the
 * default of controlled inputs and textareas in sync). The visitor then sees an error next to fields that no longer
 * hold what they entered, and the next submit sends the old values.
 *
 * Cancelling the reset is safe here: every action that succeeds redirects to a fresh page, so the reset never had
 * anything useful to do.
 */
export function keepFormValues(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
}
