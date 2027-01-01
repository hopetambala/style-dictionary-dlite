export function bindCopy(button: HTMLButtonElement, code: HTMLElement, feedback: HTMLElement = button) {
  const initial = feedback.textContent;
  let reset: number;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code.textContent!);
      feedback.textContent = 'Copied!';
    } catch {
      window.getSelection()?.selectAllChildren(code);
      feedback.textContent = 'Selected';
    }
    clearTimeout(reset);
    reset = window.setTimeout(() => { feedback.textContent = initial; }, 2200);
  });
}
