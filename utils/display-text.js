// Presentation only. Keep the original member and event records intact.
// Match whole emoji sequences without stripping digits or Indic joiners.
const emoji = /(?:\p{Regional_Indicator}{2}|[0-9#*]\uFE0F?\u20E3|(?:\p{Extended_Pictographic}[\uFE0F\p{Emoji_Modifier}]*)(?:\u200D\p{Extended_Pictographic}[\uFE0F\p{Emoji_Modifier}]*)*)/gu;

export function displayText(value) {
    if (typeof value !== 'string') return value;
    return value.replace(emoji, symbol => /^[©®™]$/.test(symbol) ? symbol : '').replace(/[ \t]{2,}/g, ' ').trim();
}
