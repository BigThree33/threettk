/** 按字素（grapheme）拆分，兼容中文、emoji 等 */
export function splitGraphemes(text: string): string[] {
  const IntlSegmenter = (
    Intl as typeof Intl & {
      Segmenter?: new (
        locales?: string | string[],
        options?: { granularity?: string }
      ) => { segment: (input: string) => Iterable<{ segment: string }> };
    }
  ).Segmenter;

  if (IntlSegmenter) {
    const segmenter = new IntlSegmenter(undefined, { granularity: 'grapheme' });
    return [...segmenter.segment(text)].map((s) => s.segment);
  }
  return [...text];
}

/** 比较两段文本的公共前缀长度（字素级） */
export function commonPrefixLength(a: string, b: string): number {
  const ga = splitGraphemes(a);
  const gb = splitGraphemes(b);
  let i = 0;
  while (i < ga.length && i < gb.length && ga[i] === gb[i]) {
    i++;
  }
  return i;
}
