import { events, view } from '@forge/bridge';

/* eslint-disable @typescript-eslint/no-explicit-any */
const input = document.getElementById('issueKey') as HTMLInputElement;
const error = document.getElementById('error')!;

const submit = () => view.submit({ issueKey: input.value.trim() });

async function main() {
  const context: any = await view.getContext();
  const saved = context?.extension?.data?.inputs?.issueKey;
  input.value = saved ?? '{{issue.key}}';
  const invalid = context?.extension?.errors?.invalidInputs?.issueKey?.message;
  if (invalid) {
    error.textContent = invalid;
    error.classList.remove('hidden');
  }
  // Save as the admin types, and when Automation asks the form to submit.
  input.addEventListener('input', () => void submit());
  events.on('AUTOMATION_ACTION_SUBMIT', () => void submit());
  document.getElementById('form')!.addEventListener('submit', (e) => {
    e.preventDefault();
    void submit();
  });
  if (!saved) await submit();
}

main().catch((err) => console.error(err));
