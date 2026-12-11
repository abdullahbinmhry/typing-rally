export const clean = text => text.normalize('NFC').replace(/\s+/gu, ' ').trim();

export function highlightPassage(element, passage, typed) {
  const target = Array.from(passage);
  const current = Array.from(clean(typed));
  let correct = 0;
  while (correct < current.length && correct < target.length && current[correct] === target[correct]) correct++;
  const highlight = (className, text) => {
    const span = document.createElement('span');
    span.className = className;
    span.textContent = text;
    return span;
  };
  const fragment = [highlight('match', target.slice(0, correct).join(''))];
  const hasError = correct < current.length;
  const extra = correct === target.length && hasError;
  if (hasError && !extra) fragment.push(highlight('mismatch', target[correct]), target.slice(correct + 1).join(''));
  else fragment.push(target.slice(correct).join(''));
  element.replaceChildren(...fragment);
  return {
    percent: Math.round(correct / target.length * 100),
    complete: correct === target.length && !hasError,
    error: !hasError ? '' : extra ? 'احذف الحروف الزائدة.' : 'فيه خطأ في الكتابة. راجع الحرف الملوّن بالأحمر.'
  };
}
