import {
  BlockNoteSchema,
  defaultInlineContentSpecs,
  filterSuggestionItems,
  createCodeBlockSpec,
} from '@blocknote/core';
import {
  useCreateBlockNote,
  SuggestionMenuController,
  getDefaultReactSlashMenuItems,
} from '@blocknote/react';
import { BlockNoteView } from '@blocknote/shadcn';
import { InlineMath } from './extensions/InlineMath';
import { MathBlock } from './extensions/MathBlock';
import { Calculator } from 'lucide-react';
import { useEffect } from 'react';
import { codeBlockOptions } from '@blocknote/code-block';

import '@blocknote/shadcn/style.css';
import { sanitizeLessonHtml } from './lesson-html';
import { useTheme } from 'next-themes';

import { lessonBlockSpecs } from './lesson-block-specs';

const schema = BlockNoteSchema.create({
  inlineContentSpecs: { ...defaultInlineContentSpecs, inlineMath: InlineMath },
  blockSpecs: {
    ...lessonBlockSpecs,
    mathBlock: MathBlock(),
    codeBlock: createCodeBlockSpec(codeBlockOptions),
  },
});

const insertInlineMathItem = (editor: typeof schema.BlockNoteEditor) => ({
  title: 'Công thức trong dòng',
  onItemClick: () => {
    editor.insertInlineContent([{ type: 'inlineMath', props: { latex: '' } }, ' ']);
  },
  aliases: ['inlinemath', 'math', 'latex'],
  group: 'Math',
  icon: <Calculator size={18} />,
});

const insertMathBlockItem = (editor: typeof schema.BlockNoteEditor) => ({
  title: 'Khối công thức',
  onItemClick: () => {
    const currentBlock = editor.getTextCursorPosition().block;
    const content = currentBlock.content;
    const isEmpty =
      !content ||
      (typeof content === 'string' && content === '') ||
      (Array.isArray(content) &&
        (content.length === 0 ||
          (content.length === 1 && content[0].type === 'text' && content[0].text === '')));

    if (isEmpty) {
      editor.updateBlock(currentBlock, {
        type: 'mathBlock',
        props: { latex: '' },
      });
    } else {
      editor.insertBlocks(
        [
          {
            type: 'mathBlock',
            props: { latex: '' },
          },
        ],
        currentBlock,
        'after',
      );
    }
  },
  aliases: ['math', 'mathblock', 'latex'],
  group: 'Math',
  icon: <Calculator size={18} />,
});

interface RichTextEditorProps {
  initialHtml: string;
  onChange: (html: string) => void;
}

export function RichTextEditor({ initialHtml, onChange }: RichTextEditorProps) {
  const editor = useCreateBlockNote({ schema });

  useEffect(() => {
    if (!initialHtml) return;
    editor.replaceBlocks(
      editor.document,
      editor.tryParseHTMLToBlocks(sanitizeLessonHtml(initialHtml)),
    );
  }, [editor, initialHtml]);

  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme === 'dark' ? 'dark' : 'light';

  return (
    <div className="flex min-h-[400px] w-full min-w-0 flex-col rounded-xl bg-background">
      <style>{`
        @media not (pointer: coarse) {
          math-field::part(virtual-keyboard-toggle) {
            display: none;
          }
          math-field::part(menu-toggle) {
            display: none;
          }
        }
        .transparent-bg .bn-container,
        .transparent-bg .bn-editor,
        .transparent-bg .ProseMirror {
          background-color: transparent !important;
          background: transparent !important;
          --bn-colors-editor-background: transparent !important;
        }
      `}</style>
      <div className="transparent-bg min-w-0 flex-1 p-2 sm:p-4">
        <BlockNoteView
          editor={editor}
          slashMenu={false}
          theme={theme}
          onChange={() => onChange(editor.blocksToHTMLLossy())}
        >
          <SuggestionMenuController
            triggerCharacter={'/'}
            getItems={async (query) =>
              filterSuggestionItems(
                [
                  ...getDefaultReactSlashMenuItems(editor),
                  insertInlineMathItem(editor),
                  insertMathBlockItem(editor),
                ],
                query,
              )
            }
          />
        </BlockNoteView>
      </div>
    </div>
  );
}
