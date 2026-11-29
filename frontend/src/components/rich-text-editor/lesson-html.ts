import DOMPurify from 'dompurify';
import { MathfieldElement } from 'mathlive';
import 'mathlive/fonts.css';

MathfieldElement.fontsDirectory = null;
MathfieldElement.soundsDirectory = null;
MathfieldElement.createHTML = (html) =>
  DOMPurify.sanitize(html, {
    FORBID_TAGS: ['a', 'img'],
    // MathLive's internal span needs this to receive typed and pasted text.
    ADD_ATTR: (attribute, tag) => attribute === 'contenteditable' && tag === 'span',
  });

export function sanitizeLessonHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    ADD_TAGS: ['math-field'],
    ADD_ATTR: ['read-only'],
    FORBID_TAGS: ['audio', 'video', 'img', 'svg', 'math', 'style', 'iframe', 'form', 'source'],
    FORBID_ATTR: ['src', 'srcset'],
  });
}
